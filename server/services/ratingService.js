const { Op } = require("sequelize");
const { sequelize, Trips, Riders, Drivers, Ratings } = require("../models");
const { viewerOf, isTripOf } = require("../common/viewer");
const {
  getPage,
  getDateRange,
  toId,
  envNumber,
} = require("../common/queryHelpers");
const AppError = require("../utils/AppError");

// After a trip, the rider rates the driver and the driver rates the rider, from 1 to 5.
//   - only a completed trip can be rated, each side rates once
//   - the rating must come within RATING_WINDOW_DAYS (7 by default) of the end of the trip
//   - the average of a person is the average of the ratings that others gave him

const windowDays = () => envNumber("RATING_WINDOW_DAYS", 7);
const round1 = (n) => Math.round(Number(n) * 10) / 10;

// The summary of the ratings of a driver or of a rider: how many, the average,
// and how many of each score. `received` is the role of the people who gave them.
async function summaryOf(field, id, received) {
  const rows = await Ratings.findAll({
    where: { [field]: id, fromRole: received },
    attributes: [
      "score",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
    ],
    group: ["score"],
    raw: true,
  });
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let sum = 0;
  for (const row of rows) {
    distribution[row.score] = Number(row.count);
    count += Number(row.count);
    sum += row.score * Number(row.count);
  }
  return {
    count,
    average: count > 0 ? round1(sum / count) : null,
    distribution,
  };
}

const ratingService = {
  // POST /rides/:tripId/rating
  rate: async (user, tripId, value) => {
    const viewer = await viewerOf(user);
    const id = toId(tripId, "tripId");

    return sequelize.transaction(async (t) => {
      const trip = await Trips.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!trip) throw new AppError(404, "trip not found");

      // who is rating: the rider or the driver of this trip
      let fromRole = null;
      if (viewer.rider && trip.riderId === viewer.rider.id) fromRole = "rider";
      if (viewer.driver && trip.driverId === viewer.driver.id)
        fromRole = "driver";
      if (!fromRole)
        throw new AppError(
          403,
          "Only the rider or the driver of the trip can rate it",
        );

      if (trip.trip_status !== "completed")
        throw new AppError(409, `A ${trip.trip_status} trip cannot be rated`);
      if (!trip.driverId) throw new AppError(409, "This trip has no driver");

      const days =
        (Date.now() - new Date(trip.finishedAt || trip.updatedAt).getTime()) /
        86400000;
      if (days > windowDays())
        throw new AppError(
          409,
          `A trip can be rated for ${windowDays()} days after it ended`,
        );

      const old = await Ratings.count({
        where: { tripId: id, fromRole },
        transaction: t,
      });
      if (old > 0) throw new AppError(409, "You already rated this trip");

      return Ratings.create(
        {
          tripId: id,
          fromRole,
          riderId: trip.riderId,
          driverId: trip.driverId,
          score: value.score,
          comment: value.comment || null,
        },
        { transaction: t },
      );
    });
  },

  // GET /rides/:tripId/ratings: the ratings of one trip (admin, rider, driver of the trip)
  forTrip: async (user, tripId) => {
    const viewer = await viewerOf(user);
    const trip = await Trips.findByPk(toId(tripId, "tripId"));
    if (!trip) throw new AppError(404, "trip not found");
    if (!isTripOf(viewer, trip))
      throw new AppError(403, "This is not your trip");
    return Ratings.findAll({
      where: { tripId: trip.id },
      order: [["id", "ASC"]],
    });
  },

  // GET /ratings?driverId=&riderId=&fromRole=&minScore=&maxScore=&from=&to=&page= (admin)
  list: async (query) => {
    const where = {};
    if (query.driverId) where.driverId = toId(query.driverId, "driverId");
    if (query.riderId) where.riderId = toId(query.riderId, "riderId");
    if (query.fromRole) {
      if (!["rider", "driver"].includes(query.fromRole))
        throw new AppError(400, "fromRole must be rider or driver");
      where.fromRole = query.fromRole;
    }
    const score = {};
    if (query.minScore) score[Op.gte] = toId(query.minScore, "minScore");
    if (query.maxScore) score[Op.lte] = toId(query.maxScore, "maxScore");
    if (Reflect.ownKeys(score).length > 0) where.score = score;
    const range = getDateRange(query);
    if (Reflect.ownKeys(range).length > 0) where.createdAt = range;

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await Ratings.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    return { data: rows, page, pageSize, total: count };
  },

  // GET /ratings/drivers/:driverId: what riders think of a driver
  driverSummary: async (user, id) => {
    const viewer = await viewerOf(user);
    const driverId = toId(id, "driverId");
    // a driver sees his own summary, a rider the summary of drivers, an admin any
    if (viewer.driver && viewer.driver.id !== driverId && !viewer.admin)
      throw new AppError(403, "You can only see your own rating");
    const driver = await Drivers.findByPk(driverId, { paranoid: false });
    if (!driver) throw new AppError(404, "driver not found");
    return {
      driverId,
      name: `${driver.firstname} ${driver.lastname}`,
      ...(await summaryOf("driverId", driverId, "rider")),
    };
  },

  // GET /ratings/riders/:riderId: what drivers think of a rider (admin, or the rider himself)
  riderSummary: async (user, id) => {
    const viewer = await viewerOf(user);
    const riderId = toId(id, "riderId");
    if (!viewer.admin && !(viewer.rider && viewer.rider.id === riderId))
      throw new AppError(403, "You can only see your own rating");
    const rider = await Riders.findByPk(riderId);
    if (!rider) throw new AppError(404, "rider not found");
    return {
      riderId,
      name: `${rider.firstname} ${rider.lastname}`,
      ...(await summaryOf("riderId", riderId, "driver")),
    };
  },

  // GET /ratings/drivers?maxAverage=3.5&minCount=5 (admin): drivers with a low average,
  // the lowest first. A driver with few ratings is left out: one bad trip says little.
  lowDrivers: async (query) => {
    const maxAverage =
      query.maxAverage === undefined ? 4 : Number(query.maxAverage);
    const minCount = query.minCount === undefined ? 5 : Number(query.minCount);
    if (!(maxAverage >= 1 && maxAverage <= 5))
      throw new AppError(400, "maxAverage must be between 1 and 5");
    if (!Number.isInteger(minCount) || minCount < 1)
      throw new AppError(400, "minCount must be a whole number");

    const rows = await Ratings.findAll({
      where: { fromRole: "rider" },
      attributes: [
        "driverId",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
        [sequelize.fn("AVG", sequelize.col("score")), "average"],
      ],
      group: ["driverId"],
      having: sequelize.literal(
        `COUNT(id) >= ${minCount} AND AVG(score) <= ${maxAverage}`,
      ),
      order: [[sequelize.literal("AVG(score)"), "ASC"]],
      raw: true,
    });
    const drivers = await Drivers.findAll({
      where: { id: rows.map((r) => r.driverId) },
      attributes: ["id", "firstname", "lastname"],
      paranoid: false,
    });
    const nameOf = new Map(
      drivers.map((d) => [d.id, `${d.firstname} ${d.lastname}`]),
    );
    return rows.map((r) => ({
      driverId: r.driverId,
      name: nameOf.get(r.driverId) || null,
      count: Number(r.count),
      average: round1(r.average),
    }));
  },
};

module.exports = ratingService;
