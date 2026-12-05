const { sequelize, Trips, Riders, Drivers, TripOffers } = require("../models");
const { distanceKm } = require("../common/geo");
const { clockTime } = require("../common/clock");
const { OPEN, WITH_DRIVER, ALL } = require("../common/rideStates");
const {
  getPage,
  getDateRange,
  toId,
  envNumber,
} = require("../common/queryHelpers");
const dispatchService = require("./dispatchService");
const tripEventService = require("./tripEventService");
const rateService = require("./rateService");
const AppError = require("../utils/AppError");

const MIN_TRIP_KM = 0.2;
const MAX_TRIP_KM = 200;

async function viewerOf(user) {
  const profile = Number(user.profileid);
  const viewer = {
    admin: profile === 1,
    rider: null,
    driver: null,
    userId: user.userid,
  };
  if (profile === 3)
    viewer.rider = await Riders.findOne({ where: { userId: user.userid } });
  if (profile === 2)
    viewer.driver = await Drivers.findOne({ where: { userId: user.userid } });
  return viewer;
}

function needDriver(viewer) {
  if (!viewer.driver)
    throw new AppError(403, "This login is not linked to a driver");
  return viewer.driver;
}

function isTripOf(viewer, trip) {
  if (viewer.admin) return true;
  if (viewer.rider && trip.riderId === viewer.rider.id) return true;
  if (viewer.driver && trip.driverId === viewer.driver.id) return true;
  return false;
}

function needDriverOfTrip(viewer, trip) {
  const driver = needDriver(viewer);
  if (trip.driverId !== driver.id)
    throw new AppError(403, "This is not your trip");
  return driver;
}

function needState(trip, states, action) {
  if (!states.includes(trip.trip_status))
    throw new AppError(409, `A ${trip.trip_status} trip cannot be ${action}`);
}

async function findTrip(id) {
  const trip = await Trips.findByPk(toId(id, "tripId"));
  if (!trip) throw new AppError(404, "trip not found");
  return trip;
}

async function change(id, work) {
  const tripId = toId(id, "tripId");
  await sequelize.transaction(async (t) => {
    const trip = await Trips.findByPk(tripId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!trip) throw new AppError(404, "trip not found");
    await work(t, trip);
  });
  return rideService.full(tripId);
}

const rideService = {
  full: async (tripId) => {
    const trip = await Trips.findByPk(tripId, {
      include: [{ model: TripOffers, as: "offers" }],
      order: [[{ model: TripOffers, as: "offers" }, "id", "ASC"]],
    });
    const now = Date.now();
    const waiting = trip.offers.find(
      (o) => o.status === "pending" && o.expiresAt.getTime() > now,
    );
    return { ...trip.toJSON(), currentOffer: waiting || null };
  },

  request: async (user, value) => {
    const viewer = await viewerOf(user);
    let riderId;
    if (viewer.rider) riderId = viewer.rider.id;
    else if (viewer.admin) {
      if (!value.riderId) throw new AppError(400, "riderId is needed");
      if (!(await Riders.findByPk(value.riderId)))
        throw new AppError(404, "rider not found");
      riderId = value.riderId;
    } else throw new AppError(403, "This login is not linked to a rider");

    const km = distanceKm(
      value.pickup.latitude,
      value.pickup.longitude,
      value.dropoff.latitude,
      value.dropoff.longitude,
    );
    if (km < MIN_TRIP_KM)
      throw new AppError(400, "The pickup and the dropoff are too close");
    if (km > MAX_TRIP_KM)
      throw new AppError(
        400,
        `The trip cannot be longer than ${MAX_TRIP_KM} km`,
      );

    const id = await sequelize.transaction(async (t) => {
      await Riders.findByPk(riderId, { transaction: t, lock: t.LOCK.UPDATE });
      const open = await Trips.count({
        where: { riderId, trip_status: OPEN },
        transaction: t,
      });
      if (open > 0)
        throw new AppError(409, "This rider already has a trip in progress");

      const now = new Date();
      const trip = await Trips.create(
        {
          riderId,
          trip_status: "requested",
          trip_starttime: clockTime(now),
          complete_distance: 0,
          pickupLatitude: value.pickup.latitude,
          pickupLongitude: value.pickup.longitude,
          dropoffLatitude: value.dropoff.latitude,
          dropoffLongitude: value.dropoff.longitude,
          requestedAt: now,
          cancellationFee: 0,
          dispatchAttempts: 0,
        },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "requested",
        to: "requested",
        userId: user.userid,
        note: `${km.toFixed(2)} km in a straight line`,
      });
      if (!(await dispatchService.offerNext(t, trip)))
        throw new AppError(409, "No driver is available near you right now");
      return trip.id;
    });

    return rideService.full(id);
  },

  get: async (user, id) => {
    const viewer = await viewerOf(user);
    let trip = await findTrip(id);
    await dispatchService.refresh(trip.id);
    trip = await findTrip(id);

    let allowed = isTripOf(viewer, trip);
    if (!allowed && viewer.driver)
      allowed =
        (await TripOffers.count({
          where: { tripId: trip.id, driverId: viewer.driver.id },
        })) > 0;
    if (!allowed) throw new AppError(403, "This is not your trip");
    return rideService.full(trip.id);
  },

  events: async (user, id) => {
    const viewer = await viewerOf(user);
    const trip = await findTrip(id);
    if (!isTripOf(viewer, trip))
      throw new AppError(403, "This is not your trip");
    return tripEventService.list(trip.id);
  },

  list: async (query) => {
    const where = {};
    if (query.status) {
      if (!ALL.includes(query.status))
        throw new AppError(400, `status must be one of: ${ALL.join(", ")}`);
      where.trip_status = query.status;
    }
    if (query.riderId) where.riderId = toId(query.riderId, "riderId");
    if (query.driverId) where.driverId = toId(query.driverId, "driverId");
    const range = getDateRange(query);
    if (Reflect.ownKeys(range).length > 0) where.requestedAt = range;

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await Trips.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    return { data: rows, page, pageSize, total: count };
  },

  mine: async (user, query) => {
    const viewer = await viewerOf(user);
    const where = {};
    if (viewer.rider) where.riderId = viewer.rider.id;
    else if (viewer.driver) where.driverId = viewer.driver.id;
    else
      throw new AppError(
        403,
        "This login is not linked to a rider or a driver",
      );
    if (query.status) {
      if (!ALL.includes(query.status))
        throw new AppError(400, `status must be one of: ${ALL.join(", ")}`);
      where.trip_status = query.status;
    }

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await Trips.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    return { data: rows, page, pageSize, total: count };
  },

  currentOffer: async (user) => {
    const driver = needDriver(await viewerOf(user));

    const old = await TripOffers.findAll({
      where: { driverId: driver.id, status: "pending" },
    });
    for (const offer of old)
      if (offer.expiresAt.getTime() <= Date.now())
        await dispatchService.refresh(offer.tripId);

    const offer = await TripOffers.findOne({
      where: { driverId: driver.id, status: "pending" },
      include: [{ model: Trips, as: "trip" }],
    });
    if (!offer || offer.expiresAt.getTime() <= Date.now()) return null;

    return {
      offerId: offer.id,
      tripId: offer.tripId,
      distanceKm: Number(offer.distanceKm),
      expiresAt: offer.expiresAt,
      secondsLeft: Math.max(
        0,
        Math.round((offer.expiresAt.getTime() - Date.now()) / 1000),
      ),
      pickup: {
        latitude: offer.trip.pickupLatitude,
        longitude: offer.trip.pickupLongitude,
      },
      dropoff: {
        latitude: offer.trip.dropoffLatitude,
        longitude: offer.trip.dropoffLongitude,
      },
    };
  },

  accept: async (user, id) => {
    const driver = needDriver(await viewerOf(user));
    await dispatchService.refresh(toId(id, "tripId"));

    return change(id, async (t, trip) => {
      needState(trip, ["requested"], "accepted");
      const offer = await TripOffers.findOne({
        where: { tripId: trip.id, driverId: driver.id, status: "pending" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!offer) throw new AppError(409, "You have no offer for this trip");

      const row = await Drivers.findByPk(driver.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const busy = await Trips.count({
        where: { driverId: driver.id, trip_status: WITH_DRIVER },
        transaction: t,
      });
      if (!row.availability || busy > 0)
        throw new AppError(409, "You cannot take a trip now");

      await offer.update(
        { status: "accepted", respondedAt: new Date() },
        { transaction: t },
      );
      await TripOffers.update(
        { status: "cancelled", respondedAt: new Date() },
        { where: { tripId: trip.id, status: "pending" }, transaction: t },
      );
      await row.update({ availability: false }, { transaction: t });
      await trip.update(
        {
          trip_status: "accepted",
          driverId: driver.id,
          acceptedAt: new Date(),
        },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "accepted",
        from: "requested",
        to: "accepted",
        userId: user.userid,
        note: `driver ${driver.id}`,
      });
    });
  },

  decline: async (user, id) => {
    const driver = needDriver(await viewerOf(user));
    await dispatchService.refresh(toId(id, "tripId"));

    return change(id, async (t, trip) => {
      needState(trip, ["requested"], "declined");
      const offer = await TripOffers.findOne({
        where: { tripId: trip.id, driverId: driver.id, status: "pending" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!offer) throw new AppError(409, "You have no offer for this trip");

      await offer.update(
        { status: "declined", respondedAt: new Date() },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "offer_declined",
        from: "requested",
        to: "requested",
        userId: user.userid,
        note: `driver ${driver.id}`,
      });
      if (!(await dispatchService.offerNext(t, trip)))
        await dispatchService.giveUp(t, trip, "No driver answered");
    });
  },

  arrived: async (user, id) => {
    const viewer = await viewerOf(user);
    return change(id, async (t, trip) => {
      needDriverOfTrip(viewer, trip);
      needState(trip, ["accepted"], "marked as arrived");
      await trip.update(
        { trip_status: "arrived", arrivedAt: new Date() },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "arrived",
        from: "accepted",
        to: "arrived",
        userId: user.userid,
      });
    });
  },

  start: async (user, id) => {
    const viewer = await viewerOf(user);
    return change(id, async (t, trip) => {
      needDriverOfTrip(viewer, trip);
      needState(trip, ["arrived"], "started");
      await trip.update(
        { trip_status: "in_progress", startedAt: new Date() },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "started",
        from: "arrived",
        to: "in_progress",
        userId: user.userid,
      });
    });
  },

  finish: async (user, id, value) => {
    const viewer = await viewerOf(user);
    return change(id, async (t, trip) => {
      const driver = needDriverOfTrip(viewer, trip);
      needState(trip, ["in_progress"], "finished");

      const line = distanceKm(
        trip.pickupLatitude,
        trip.pickupLongitude,
        trip.dropoffLatitude,
        trip.dropoffLongitude,
      );
      const km = value.distanceKm === undefined ? line : value.distanceKm;
      if (km < line * 0.95 || km > line * 3)
        throw new AppError(
          400,
          `distanceKm must be between ${(line * 0.95).toFixed(2)} and ${(line * 3).toFixed(2)}`,
        );

      const fare = await rateService.fareFor(km, trip.startedAt);
      const now = new Date();
      await trip.update(
        {
          trip_status: "completed",
          finishedAt: now,
          trip_endtime: clockTime(now),
          complete_distance: Math.round(km * 100) / 100,
          total_amount: fare.amount,
          paymentStatus: "unpaid",
        },
        { transaction: t },
      );
      await Drivers.update(
        { availability: true },
        { where: { id: driver.id }, transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "finished",
        from: "in_progress",
        to: "completed",
        userId: user.userid,
        note: `${km.toFixed(2)} km, ${fare.amount.toFixed(2)} at ${fare.rate}/km (${fare.tariffName})`,
      });
    });
  },

  cancel: async (user, id, value) => {
    const viewer = await viewerOf(user);
    const reason = value.reason || null;

    return change(id, async (t, trip) => {
      if (!isTripOf(viewer, trip))
        throw new AppError(403, "This is not your trip");
      needState(trip, ["requested", "accepted", "arrived"], "cancelled");
      const from = trip.trip_status;

      if (viewer.driver && !viewer.admin) {
        if (from === "requested")
          throw new AppError(409, "Decline the offer instead");
        await Drivers.update(
          { availability: true },
          { where: { id: viewer.driver.id }, transaction: t },
        );
        await trip.update(
          {
            trip_status: "requested",
            driverId: null,
            acceptedAt: null,
            arrivedAt: null,
          },
          { transaction: t },
        );
        await tripEventService.record(t, trip.id, {
          type: "driver_cancelled",
          from,
          to: "requested",
          userId: user.userid,
          note: reason,
        });
        if (!(await dispatchService.offerNext(t, trip)))
          await dispatchService.giveUp(t, trip, "No other driver is available");
        return;
      }

      let fee = 0;
      if (viewer.rider && trip.acceptedAt) {
        const seconds = (Date.now() - trip.acceptedAt.getTime()) / 1000;
        if (seconds > envNumber("CANCEL_GRACE_SECONDS", 60))
          fee = envNumber("CANCEL_FEE", 5);
      }

      if (trip.driverId)
        await Drivers.update(
          { availability: true },
          { where: { id: trip.driverId }, transaction: t },
        );
      await TripOffers.update(
        { status: "cancelled", respondedAt: new Date() },
        { where: { tripId: trip.id, status: "pending" }, transaction: t },
      );
      await trip.update(
        {
          trip_status: "cancelled",
          cancelledAt: new Date(),
          cancelledBy: viewer.admin ? "admin" : "rider",
          cancelReason: reason,
          cancellationFee: fee,
          total_amount: fee > 0 ? fee : null,
          paymentStatus: fee > 0 ? "unpaid" : null,
        },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "cancelled",
        from,
        to: "cancelled",
        userId: user.userid,
        note:
          fee > 0
            ? `fee ${fee.toFixed(2)}${reason ? ", " + reason : ""}`
            : reason,
      });
    });
  },
};

module.exports = rideService;
