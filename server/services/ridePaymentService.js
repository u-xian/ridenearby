const { Op } = require("sequelize");
const {
  sequelize,
  Trips,
  Riders,
  Drivers,
  Payments,
  Refunds,
} = require("../models");
const { providerNameFor, byName } = require("../payment/Index");
const { viewerOf, isTripOf } = require("../common/viewer");
const {
  getPage,
  getDateRange,
  toId,
  envNumber,
} = require("../common/queryHelpers");
const AppError = require("../utils/AppError");

const PAYMENT_STATES = ["pending", "paid", "failed", "refunded"];
const METHODS = ["card", "momo", "cash"];

const currency = () => (process.env.PAYMENT_CURRENCY || "CAD").toUpperCase();
const cents = (value) => Math.round(Number(value) * 100);
const money = (value) => Math.round(Number(value) * 100) / 100;
const minutesSince = (date) => (Date.now() - new Date(date).getTime()) / 60000;

async function findTrip(id) {
  const trip = await Trips.findByPk(toId(id, "tripId"));
  if (!trip) throw new AppError(404, "trip not found");
  return trip;
}

function amountDue(trip) {
  const payable =
    trip.trip_status === "completed" ||
    (trip.trip_status === "cancelled" && Number(trip.cancellationFee) > 0);
  if (!payable)
    throw new AppError(409, `A ${trip.trip_status} trip cannot be paid`);
  const amount = money(trip.total_amount);
  if (!(amount > 0)) throw new AppError(409, "This trip has nothing to pay");
  return amount;
}

function checkPayer(viewer, trip, method) {
  if (method === "cash") {
    const isDriver = viewer.driver && trip.driverId === viewer.driver.id;
    if (!isDriver && !viewer.admin)
      throw new AppError(
        403,
        "Only the driver of the trip or an admin can record a cash payment",
      );
    return;
  }
  if (!viewer.rider || trip.riderId !== viewer.rider.id)
    throw new AppError(403, "Only the rider of the trip can pay by " + method);
}

async function settle(paymentId, result) {
  return sequelize.transaction(async (t) => {
    const payment = await Payments.findByPk(paymentId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (payment.status !== "pending") return payment;

    const changes = {};
    if (result.reference) changes.reference = result.reference;
    if (result.status !== "pending") changes.status = result.status;
    if (result.status === "paid") changes.paidAt = new Date();
    if (result.status === "failed")
      changes.failureReason = String(result.reason || "Payment failed").slice(
        0,
        255,
      );
    await payment.update(changes, { transaction: t });

    await Trips.update(
      {
        paymentStatus: payment.status,
        paymentReference: payment.reference,
        paidAt: payment.status === "paid" ? payment.paidAt : null,
      },
      { where: { id: payment.tripId }, transaction: t },
    );
    return payment;
  });
}

async function refresh(payment) {
  if (payment.status !== "pending") return payment;

  if (!payment.reference) {
    if (minutesSince(payment.createdAt) < 1) return payment;
    return settle(payment.id, {
      status: "failed",
      reason: "The provider did not answer",
    });
  }

  let result;
  try {
    result = await byName(payment.provider).getStatus(payment.reference);
  } catch (error) {
    return payment;
  }

  if (result.status === "pending" && payment.provider === "momo") {
    if (minutesSince(payment.createdAt) >= envNumber("MOMO_TIMEOUT_MINUTES", 5))
      result = { status: "failed", reason: "The payer did not answer in time" };
  }
  if (result.status === "pending") return payment;
  return settle(payment.id, result);
}

async function refreshTrip(tripId) {
  const waiting = await Payments.findAll({
    where: { tripId, status: "pending" },
  });
  for (const payment of waiting) await refresh(payment);
}

function viewOf(payment, extra = {}) {
  return { ...payment.toJSON(), ...extra };
}

const ridePaymentService = {
  pay: async (user, id, value) => {
    const viewer = await viewerOf(user);
    const trip = await findTrip(id);
    checkPayer(viewer, trip, value.method);
    amountDue(trip);

    await refreshTrip(trip.id);

    let payment;
    try {
      payment = await sequelize.transaction(async (t) => {
        const row = await Trips.findByPk(trip.id, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        const amount = amountDue(row);
        const taken = await Payments.findOne({
          where: {
            tripId: row.id,
            status: { [Op.in]: ["pending", "paid", "refunded"] },
          },
          transaction: t,
        });
        if (taken?.status === "paid")
          throw new AppError(409, "This trip is already paid");
        if (taken?.status === "pending")
          throw new AppError(409, "A payment is already waiting for this trip");
        if (taken?.status === "refunded")
          throw new AppError(409, "This trip was refunded");

        return Payments.create(
          {
            tripId: row.id,
            riderId: row.riderId,
            method: value.method,
            provider: providerNameFor(value.method),
            amount,
            currency: currency(),
            status: "pending",
            phone: value.phone || null,
            createdBy: user.userid,
          },
          { transaction: t },
        );
      });
    } catch (error) {
      if (error.name === "SequelizeUniqueConstraintError")
        throw new AppError(409, "A payment is already waiting for this trip");
      throw error;
    }

    let answer;
    try {
      answer = await byName(payment.provider).createPayment({
        paymentId: payment.id,
        tripId: trip.id,
        amount: payment.amount,
        currency: payment.currency,
        method: value.method,
        paymentMethod: value.paymentMethod,
        phone: value.phone,
      });
    } catch (error) {
      await settle(payment.id, { status: "failed", reason: error.message });
      throw new AppError(402, `Payment failed: ${error.message}`);
    }

    const saved = await settle(payment.id, answer);
    return viewOf(saved, { clientSecret: answer.clientSecret || null });
  },

  forTrip: async (user, id) => {
    const viewer = await viewerOf(user);
    const trip = await findTrip(id);
    if (!isTripOf(viewer, trip))
      throw new AppError(403, "This is not your trip");
    await refreshTrip(trip.id);
    return Payments.findAll({
      where: { tripId: trip.id },
      include: [{ model: Refunds, as: "refunds" }],
      order: [["id", "ASC"]],
    });
  },

  refund: async (user, id, value) => {
    const viewer = await viewerOf(user);
    if (!viewer.admin) throw new AppError(403, "Only an admin can refund");
    const trip = await findTrip(id);
    await refreshTrip(trip.id);

    const { payment, refund } = await sequelize.transaction(async (t) => {
      const row = await Payments.findOne({
        where: { tripId: trip.id, status: "paid" },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!row)
        throw new AppError(409, "This trip has no paid payment to refund");

      const left = money(Number(row.amount) - Number(row.refundedAmount));
      const amount = value.amount === undefined ? left : money(value.amount);
      if (amount <= 0 || cents(amount) > cents(left))
        throw new AppError(
          400,
          `amount must be between 0.01 and ${left.toFixed(2)}`,
        );
      if (row.method === "momo" && !row.phone)
        throw new AppError(409, "This payment has no phone number");

      const created = await Refunds.create(
        {
          paymentId: row.id,
          amount,
          reason: value.reason,
          status: "pending",
          createdBy: user.userid,
        },
        { transaction: t },
      );
      await row.update(
        { refundedAmount: money(Number(row.refundedAmount) + amount) },
        { transaction: t },
      );
      return { payment: row, refund: created };
    });

    let answer;
    try {
      answer = await byName(payment.provider).refund({
        reference: payment.reference,
        amount: refund.amount,
        phone: payment.phone,
        paymentId: payment.id,
        refundId: refund.id,
      });
    } catch (error) {
      await sequelize.transaction(async (t) => {
        const row = await Payments.findByPk(payment.id, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        await row.update(
          {
            refundedAmount: money(
              Number(row.refundedAmount) - Number(refund.amount),
            ),
          },
          { transaction: t },
        );
        await refund.update({ status: "failed" }, { transaction: t });
      });
      throw new AppError(402, `Refund failed: ${error.message}`);
    }

    await sequelize.transaction(async (t) => {
      const row = await Payments.findByPk(payment.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      await refund.update(
        { reference: answer.reference, status: answer.status },
        { transaction: t },
      );
      if (cents(row.refundedAmount) >= cents(row.amount)) {
        await row.update({ status: "refunded" }, { transaction: t });
        await Trips.update(
          { paymentStatus: "refunded" },
          { where: { id: trip.id }, transaction: t },
        );
      }
    });

    return Payments.findByPk(payment.id, {
      include: [{ model: Refunds, as: "refunds" }],
    });
  },

  list: async (query) => {
    const where = {};
    if (query.status) {
      if (!PAYMENT_STATES.includes(query.status))
        throw new AppError(
          400,
          `status must be one of: ${PAYMENT_STATES.join(", ")}`,
        );
      where.status = query.status;
    }
    if (query.method) {
      if (!METHODS.includes(query.method))
        throw new AppError(400, `method must be one of: ${METHODS.join(", ")}`);
      where.method = query.method;
    }
    if (query.tripId) where.tripId = toId(query.tripId, "tripId");
    if (query.riderId) where.riderId = toId(query.riderId, "riderId");
    const range = getDateRange(query);
    if (Reflect.ownKeys(range).length > 0) where.createdAt = range;

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await Payments.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    return { data: rows, page, pageSize, total: count };
  },

  get: async (id) => {
    const payment = await Payments.findByPk(toId(id, "paymentId"), {
      include: [{ model: Refunds, as: "refunds" }],
    });
    if (!payment) throw new AppError(404, "payment not found");
    await refresh(payment);
    return Payments.findByPk(payment.id, {
      include: [{ model: Refunds, as: "refunds" }],
    });
  },

  summary: async (query) => {
    const where = { status: { [Op.in]: ["paid", "refunded"] } };
    const range = getDateRange(query);
    if (Reflect.ownKeys(range).length > 0) where.paidAt = range;

    const rows = await Payments.findAll({
      where,
      attributes: [
        "method",
        [sequelize.fn("COUNT", sequelize.col("id")), "count"],
        [sequelize.fn("SUM", sequelize.col("amount")), "collected"],
        [sequelize.fn("SUM", sequelize.col("refundedAmount")), "refunded"],
      ],
      group: ["method"],
      order: [["method", "ASC"]],
      raw: true,
    });

    const byMethod = rows.map((r) => ({
      method: r.method,
      count: Number(r.count),
      collected: money(r.collected),
      refunded: money(r.refunded),
      net: money(Number(r.collected) - Number(r.refunded)),
    }));
    const total = byMethod.reduce(
      (sum, r) => ({
        count: sum.count + r.count,
        collected: money(sum.collected + r.collected),
        refunded: money(sum.refunded + r.refunded),
        net: money(sum.net + r.net),
      }),
      { count: 0, collected: 0, refunded: 0, net: 0 },
    );
    return { currency: currency(), byMethod, total };
  },

  receipt: async (user, id) => {
    const viewer = await viewerOf(user);
    const trip = await findTrip(id);
    if (!isTripOf(viewer, trip))
      throw new AppError(403, "This is not your trip");
    await refreshTrip(trip.id);

    const payment = await Payments.findOne({
      where: { tripId: trip.id, status: { [Op.in]: ["paid", "refunded"] } },
      include: [
        {
          model: Refunds,
          as: "refunds",
          where: { status: { [Op.ne]: "failed" } },
          required: false,
        },
      ],
    });
    if (!payment)
      throw new AppError(
        409,
        "This trip has no paid payment, so there is no receipt",
      );

    const rider = await Riders.findByPk(trip.riderId);
    const driver = trip.driverId ? await Drivers.findByPk(trip.driverId) : null;
    const nameOf = (person) =>
      person ? `${person.firstname} ${person.lastname}` : null;
    const refunded = money(payment.refundedAmount);
    const day = payment.paidAt.toISOString().slice(0, 10).replace(/-/g, "");

    return {
      receiptNumber: `RN-${day}-${String(payment.id).padStart(6, "0")}`,
      issuedAt: payment.paidAt,
      rider: nameOf(rider),
      driver: nameOf(driver),
      trip: {
        id: trip.id,
        status: trip.trip_status,
        distanceKm: Number(trip.complete_distance),
        startedAt: trip.startedAt,
        finishedAt: trip.finishedAt,
        pickup: {
          latitude: trip.pickupLatitude,
          longitude: trip.pickupLongitude,
        },
        dropoff: {
          latitude: trip.dropoffLatitude,
          longitude: trip.dropoffLongitude,
        },
      },
      payment: {
        id: payment.id,
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        amount: money(payment.amount),
        currency: payment.currency,
      },
      refunds: payment.refunds.map((r) => ({
        id: r.id,
        amount: money(r.amount),
        reason: r.reason,
        status: r.status,
        date: r.createdAt,
      })),
      refunded,
      netPaid: money(Number(payment.amount) - refunded),
    };
  },
};

module.exports = ridePaymentService;
