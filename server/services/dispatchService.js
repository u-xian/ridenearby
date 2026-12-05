const { Op } = require("sequelize");
const { sequelize, Drivers, Vehicle, Trips, TripOffers } = require("../models");
const { findClosestDrivers } = require("../common/geo");
const { WITH_DRIVER } = require("../common/rideStates");
const { envNumber } = require("../common/queryHelpers");
const tripEventService = require("../services/tripEventService");

const offerSeconds = () => envNumber("OFFER_SECONDS", 30);
const maxPickupKm = () => envNumber("MAX_PICKUP_KM", 10);
const maxAttempts = () => envNumber("MAX_DISPATCH_ATTEMPTS", 5);
const maxPositionAge = () => envNumber("DRIVER_POSITION_MAX_AGE_MINUTES", 2);

const ids = (rows, field) => rows.map((row) => row[field]);

async function findDriver(t, trip) {
  const since = new Date(Date.now() - maxPositionAge() * 60 * 1000);

  const asked = await TripOffers.findAll({
    where: { tripId: trip.id },
    attributes: ["driverId"],
    transaction: t,
  });
  const onTrip = await Trips.findAll({
    where: { trip_status: WITH_DRIVER, driverId: { [Op.ne]: null } },
    attributes: ["driverId"],
    transaction: t,
  });
  const holding = await TripOffers.findAll({
    where: { status: "pending", expiresAt: { [Op.gt]: new Date() } },
    attributes: ["driverId"],
    transaction: t,
  });
  const excluded = [
    ...ids(asked, "driverId"),
    ...ids(onTrip, "driverId"),
    ...ids(holding, "driverId"),
  ];

  const where = { availability: true, locationUpdatedAt: { [Op.gte]: since } };
  if (excluded.length > 0) where.id = { [Op.notIn]: excluded };

  const drivers = await Drivers.findAll({
    where,
    include: [
      {
        model: Vehicle,
        as: "vehicles",
        where: { isActive: true },
        required: true,
      },
    ],
    transaction: t,
  });

  const pickup = {
    latitude: trip.pickupLatitude,
    longitude: trip.pickupLongitude,
  };
  const [best] = findClosestDrivers(pickup, drivers, 1);
  if (!best || best.km > maxPickupKm()) return null;
  return best;
}

const dispatchService = {
  offerNext: async (t, trip) => {
    if (trip.dispatchAttempts >= maxAttempts()) return false;
    const best = await findDriver(t, trip);
    if (!best) return false;

    await TripOffers.create(
      {
        tripId: trip.id,
        driverId: best.driver.id,
        status: "pending",
        distanceKm: Math.round(best.km * 100) / 100,
        expiresAt: new Date(Date.now() + offerSeconds() * 1000),
      },
      { transaction: t },
    );
    await trip.update(
      { dispatchAttempts: trip.dispatchAttempts + 1 },
      { transaction: t },
    );
    await tripEventService.record(t, trip.id, {
      type: "offered",
      from: trip.trip_status,
      to: trip.trip_status,
      note: `driver ${best.driver.id}, ${best.km.toFixed(2)} km away`,
    });
    return true;
  },

  giveUp: async (t, trip, reason) => {
    const from = trip.trip_status;
    await trip.update(
      {
        trip_status: "cancelled",
        cancelledAt: new Date(),
        cancelledBy: "system",
        cancelReason: reason,
      },
      { transaction: t },
    );
    await tripEventService.record(t, trip.id, {
      type: "no_driver",
      from,
      to: "cancelled",
      note: reason,
    });
  },

  expireOverdue: async (t, trip) => {
    const overdue = await TripOffers.findAll({
      where: {
        tripId: trip.id,
        status: "pending",
        expiresAt: { [Op.lte]: new Date() },
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    for (const offer of overdue) {
      await offer.update(
        { status: "expired", respondedAt: new Date() },
        { transaction: t },
      );
      await tripEventService.record(t, trip.id, {
        type: "offer_expired",
        from: trip.trip_status,
        to: trip.trip_status,
        note: `driver ${offer.driverId}`,
      });
    }
    return overdue.length;
  },

  refresh: async (tripId) => {
    await sequelize.transaction(async (t) => {
      const trip = await Trips.findByPk(tripId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!trip || trip.trip_status !== "requested") return;
      if ((await dispatchService.expireOverdue(t, trip)) === 0) return;
      if (!(await dispatchService.offerNext(t, trip)))
        await dispatchService.giveUp(t, trip, "No driver answered");
    });
  },

  sweep: async () => {
    const trips = await Trips.findAll({
      where: { trip_status: "requested" },
      attributes: ["id"],
    });
    for (const trip of trips) await dispatchService.refresh(trip.id);
    return { checked: trips.length };
  },
};

module.exports = dispatchService;
