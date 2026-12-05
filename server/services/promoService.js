const { Op } = require("sequelize");
const {
  sequelize,
  Trips,
  Payments,
  PromoCodes,
  PromoRedemptions,
} = require("../models");
const { viewerOf } = require("../common/viewer");
const { getPage, toId, envNumber } = require("../common/queryHelpers");
const { money, cents } = require("../common/money");
const tripEventService = require("./tripEventService");
const AppError = require("../utils/AppError");

// Promo codes: a discount on the fare of a finished trip, before it is paid.
//
//   admin:  makes the codes (percent or fixed amount, limits, dates)
//   rider:  gives a code for a completed trip that is not paid yet. The fare of the trip
//           (total_amount) becomes the fare after the discount, so the payment
//           and the receipt use it. The fare before is kept in PromoRedemptions.
//
// A code can have: a start and an end date, a total number of uses, a number of uses for
// each rider, a smallest fare, and a limit for what a percent code can take off.
// The fare never goes under PROMO_MIN_PAYABLE (1 by default), so a trip is never free.
//
// The driver is paid from what the rider pays (see earningService), so a discount
// also lowers the share of the driver.

const minPayable = () => envNumber("PROMO_MIN_PAYABLE", 1);
const upper = (code) => String(code).trim().toUpperCase();

// What a code takes off a fare. 0 means that it takes nothing.
function discountFor(promo, fare) {
  let discount =
    promo.type === "percent"
      ? (fare * Number(promo.value)) / 100
      : Number(promo.value);
  if (promo.type === "percent" && promo.maxDiscount !== null)
    discount = Math.min(discount, Number(promo.maxDiscount));
  discount = Math.min(discount, fare - minPayable()); // the rider always pays something
  return Math.max(0, money(discount));
}

// Why a code cannot be used now, or null if it can. Needs the trip and the rider.
async function whyNot(promo, trip, t) {
  const now = new Date();
  if (!promo || !promo.isActive) return [404, "Promo code not found"];
  if (promo.startsAt && promo.startsAt > now)
    return [409, "This promo code is not active yet"];
  if (promo.expiresAt && promo.expiresAt < now)
    return [409, "This promo code has expired"];
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses)
    return [409, "This promo code has no uses left"];

  const fare = money(trip.total_amount);
  if (fare < Number(promo.minFare))
    return [
      409,
      `This promo code needs a fare of at least ${Number(promo.minFare).toFixed(2)}`,
    ];

  const byRider = await PromoRedemptions.count({
    where: { promoId: promo.id, riderId: trip.riderId },
    transaction: t,
  });
  if (byRider >= promo.maxUsesPerRider)
    return [409, "You already used this promo code"];

  if (discountFor(promo, fare) <= 0)
    return [409, "This promo code gives no discount on this trip"];
  return null;
}

// The trip must be finished, not paid and not started to be paid, and without a code
async function checkTrip(viewer, trip, t) {
  if (!viewer.rider || trip.riderId !== viewer.rider.id)
    throw new AppError(403, "Only the rider of the trip can use a promo code");
  if (trip.trip_status !== "completed")
    throw new AppError(
      409,
      `A ${trip.trip_status} trip cannot take a promo code`,
    );
  if (!(money(trip.total_amount) > 0))
    throw new AppError(409, "This trip has no fare");

  const taken = await PromoRedemptions.count({
    where: { tripId: trip.id },
    transaction: t,
  });
  if (taken > 0) throw new AppError(409, "This trip already has a promo code");
  const paid = await Payments.count({
    where: {
      tripId: trip.id,
      status: { [Op.in]: ["pending", "paid", "refunded"] },
    },
    transaction: t,
  });
  if (paid > 0)
    throw new AppError(
      409,
      "A promo code cannot be added after the payment started",
    );
}

const promoService = {
  // POST /promos (admin)
  create: async (user, value) => {
    if (value.startsAt && value.expiresAt && value.expiresAt <= value.startsAt)
      throw new AppError(400, "expiresAt must be after startsAt");
    if (value.expiresAt && value.expiresAt <= new Date())
      throw new AppError(400, "expiresAt must be in the future");
    const code = upper(value.code);
    if (await PromoCodes.findOne({ where: { code } }))
      throw new AppError(409, "This promo code already exists");

    return PromoCodes.create({
      ...value,
      code,
      maxDiscount: value.maxDiscount ?? null,
      maxUses: value.maxUses ?? null,
      startsAt: value.startsAt ?? null,
      expiresAt: value.expiresAt ?? null,
      createdBy: user.userid,
    });
  },

  // GET /promos?active=true&valid=true&page= (admin)
  //   active: the switch of the code.  valid: active, in its dates and with uses left.
  list: async (query) => {
    const where = {};
    if (query.active !== undefined) {
      if (!["true", "false"].includes(query.active))
        throw new AppError(400, "active must be true or false");
      where.isActive = query.active === "true";
    }
    if (query.valid === "true") {
      const now = new Date();
      where.isActive = true;
      where[Op.and] = [
        { [Op.or]: [{ startsAt: null }, { startsAt: { [Op.lte]: now } }] },
        { [Op.or]: [{ expiresAt: null }, { expiresAt: { [Op.gt]: now } }] },
        {
          [Op.or]: [
            { maxUses: null },
            sequelize.where(
              sequelize.col("usedCount"),
              Op.lt,
              sequelize.col("maxUses"),
            ),
          ],
        },
      ];
    }

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await PromoCodes.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    return { data: rows, page, pageSize, total: count };
  },

  // GET /promos/:promoId (admin): the code and what it cost
  get: async (id) => {
    const promo = await PromoCodes.findByPk(toId(id, "promoId"));
    if (!promo) throw new AppError(404, "promo code not found");
    const total = await PromoRedemptions.sum("discount", {
      where: { promoId: promo.id },
    });
    const riders = await PromoRedemptions.count({
      where: { promoId: promo.id },
      distinct: true,
      col: "riderId",
    });
    return { ...promo.toJSON(), totalDiscount: money(total), riders };
  },

  // PUT /promos/:promoId (admin)
  update: async (id, value) => {
    const promo = await PromoCodes.findByPk(toId(id, "promoId"));
    if (!promo) throw new AppError(404, "promo code not found");

    const startsAt =
      value.startsAt === undefined ? promo.startsAt : value.startsAt;
    const expiresAt =
      value.expiresAt === undefined ? promo.expiresAt : value.expiresAt;
    if (startsAt && expiresAt && new Date(expiresAt) <= new Date(startsAt))
      throw new AppError(400, "expiresAt must be after startsAt");
    if (
      value.maxUses !== undefined &&
      value.maxUses !== null &&
      value.maxUses < promo.usedCount
    )
      throw new AppError(
        400,
        `maxUses cannot be less than the ${promo.usedCount} uses so far`,
      );
    if (value.maxDiscount && promo.type === "fixed")
      throw new AppError(400, "A fixed code has no maxDiscount");

    await promo.update(value);
    return promo;
  },

  // GET /promos/preview?tripId=&code= (rider): what the code would take off, nothing is saved
  preview: async (user, query) => {
    if (!query.code) throw new AppError(400, "code is needed");
    const viewer = await viewerOf(user);
    const trip = await Trips.findByPk(toId(query.tripId, "tripId"));
    if (!trip) throw new AppError(404, "trip not found");
    await checkTrip(viewer, trip, null);

    const promo = await PromoCodes.findOne({
      where: { code: upper(query.code) },
    });
    const problem = await whyNot(promo, trip, null);
    if (problem) throw new AppError(problem[0], problem[1]);

    const fare = money(trip.total_amount);
    const discount = discountFor(promo, fare);
    return {
      code: promo.code,
      fare,
      discount,
      fareAfter: money(fare - discount),
    };
  },

  // POST /rides/:tripId/promo (rider)
  apply: async (user, tripId, value) => {
    const viewer = await viewerOf(user);
    const id = toId(tripId, "tripId");

    return sequelize.transaction(async (t) => {
      // the trip and the code are locked: two calls cannot use the last use of a code
      const trip = await Trips.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!trip) throw new AppError(404, "trip not found");
      await checkTrip(viewer, trip, t);

      const promo = await PromoCodes.findOne({
        where: { code: upper(value.code) },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const problem = await whyNot(promo, trip, t);
      if (problem) throw new AppError(problem[0], problem[1]);

      const fare = money(trip.total_amount);
      const discount = discountFor(promo, fare);
      const fareAfter = money(fare - discount);
      if (cents(fareAfter) + cents(discount) !== cents(fare))
        throw new Error("promo arithmetic");

      const redemption = await PromoRedemptions.create(
        {
          promoId: promo.id,
          tripId: trip.id,
          riderId: trip.riderId,
          fareBefore: fare,
          discount,
          fareAfter,
        },
        { transaction: t },
      );
      await promo.update(
        { usedCount: promo.usedCount + 1 },
        { transaction: t },
      );
      await trip.update({ total_amount: fareAfter }, { transaction: t });
      await tripEventService.record(t, trip.id, {
        type: "promo_applied",
        userId: user.userid,
        note: `${promo.code}: ${fare.toFixed(2)} - ${discount.toFixed(2)} = ${fareAfter.toFixed(2)}`,
      });
      return redemption;
    });
  },
};

module.exports = promoService;
