const { Op } = require("sequelize");
const {
  sequelize,
  Drivers,
  Trips,
  Payments,
  DriverEarnings,
} = require("../models");
const { viewerOf } = require("../common/viewer");
const {
  getPage,
  getDateRange,
  toId,
  envNumber,
} = require("../common/queryHelpers");
const { money } = require("../common/money");
const AppError = require("../utils/AppError");

// What the drivers earn.
//
// Each paid payment of a trip gives one earning to the driver of the trip:
//   gross       what the rider paid, after the refunds
//   commission  COMMISSION_PERCENT of the gross (20 by default), kept by the company
//   driverAmount  gross - commission
//
// A rider who pays in cash gives the money to the driver himself, so the company
// does not owe him his share, he owes the commission:
//   netAmount = driverAmount - cashHeld
//   card or MoMo: netAmount = driverAmount      (the company owes it)
//   cash:         netAmount = - commission      (the driver owes it)
//
// balance = sum of (netAmount - settledAmount). Payouts raise settledAmount.
// The earnings are written when somebody asks for them (sync), so the payment
// code does not need to know about them. A refund after a payout makes the
// balance smaller the next time.

const commissionPercent = () =>
  Math.min(100, envNumber("COMMISSION_PERCENT", 20));

// The figures of an earning, from its payment
function figuresOf(payment, percent) {
  const gross = money(Number(payment.amount) - Number(payment.refundedAmount));
  const commission = money((gross * percent) / 100);
  const driverAmount = money(gross - commission);
  const cashHeld = payment.method === "cash" ? gross : 0;
  return {
    gross,
    refunded: money(payment.refundedAmount),
    commission,
    driverAmount,
    cashHeld,
    netAmount: money(driverAmount - cashHeld),
  };
}

// Who is asking: the id of the driver, or null for an admin who wants everyone
async function driverScope(user, query) {
  const viewer = await viewerOf(user);
  if (viewer.driver) return viewer.driver.id;
  if (!viewer.admin)
    throw new AppError(403, "This login is not linked to a driver");
  return query.driverId ? toId(query.driverId, "driverId") : null;
}

// The totals of a driver, from the rows of the ledger
function totalsOf(row) {
  const net = money(row.net);
  const settled = money(row.settled);
  return {
    trips: Number(row.trips || 0),
    gross: money(row.gross),
    commission: money(row.commission),
    driverAmount: money(row.driverAmount),
    cashHeld: money(row.cashHeld),
    net,
    settled,
    balance: money(net - settled), // positive: the company owes it, negative: the driver owes it
  };
}

const sums = [
  [sequelize.fn("COUNT", sequelize.col("id")), "trips"],
  [sequelize.fn("SUM", sequelize.col("gross")), "gross"],
  [sequelize.fn("SUM", sequelize.col("commission")), "commission"],
  [sequelize.fn("SUM", sequelize.col("driverAmount")), "driverAmount"],
  [sequelize.fn("SUM", sequelize.col("cashHeld")), "cashHeld"],
  [sequelize.fn("SUM", sequelize.col("netAmount")), "net"],
  [sequelize.fn("SUM", sequelize.col("settledAmount")), "settled"],
];

const earningService = {
  commissionPercent,

  // Writes the earnings of the payments that have none, and corrects the ones
  // whose payment was refunded since. driverId: one driver, or null for all.
  sync: async (driverId = null) => {
    const payments = await Payments.findAll({
      where: { status: { [Op.in]: ["paid", "refunded"] } },
      include: [
        {
          model: Trips,
          as: "trip",
          attributes: ["id", "driverId"],
          where: { driverId: driverId || { [Op.ne]: null } },
          required: true,
        },
      ],
    });
    if (payments.length === 0) return 0;

    const saved = await DriverEarnings.findAll({
      where: { paymentId: payments.map((p) => p.id) },
    });
    const byPayment = new Map(saved.map((e) => [e.paymentId, e]));

    let changed = 0;
    for (const payment of payments) {
      const earning = byPayment.get(payment.id);
      if (!earning) {
        try {
          await DriverEarnings.create({
            driverId: payment.trip.driverId,
            tripId: payment.tripId,
            paymentId: payment.id,
            method: payment.method,
            commissionPercent: commissionPercent(),
            settledAmount: 0,
            ...figuresOf(payment, commissionPercent()),
          });
          changed++;
        } catch (error) {
          // another call wrote it at the same time
          if (error.name !== "SequelizeUniqueConstraintError") throw error;
        }
      } else if (money(earning.refunded) !== money(payment.refundedAmount)) {
        // a refund since: the percent of the day of the payment is kept
        await earning.update(
          figuresOf(payment, Number(earning.commissionPercent)),
        );
        changed++;
      }
    }
    return changed;
  },

  // GET /earnings?driverId=&from=&to=&page=
  list: async (user, query) => {
    const driverId = await driverScope(user, query);
    await earningService.sync(driverId);

    const where = {};
    if (driverId) where.driverId = driverId;
    const range = getDateRange(query);
    if (Reflect.ownKeys(range).length > 0) where.createdAt = range;

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await DriverEarnings.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    const totals = await DriverEarnings.findOne({
      where,
      attributes: sums,
      raw: true,
    });
    return {
      data: rows,
      page,
      pageSize,
      total: count,
      totals: totalsOf(totals),
    };
  },

  // GET /earnings/balance?driverId=
  balance: async (user, query) => {
    const driverId = await driverScope(user, query);
    if (!driverId) throw new AppError(400, "driverId is needed");
    return earningService.balanceOf(driverId);
  },

  balanceOf: async (driverId) => {
    await earningService.sync(driverId);
    const row = await DriverEarnings.findOne({
      where: { driverId },
      attributes: sums,
      raw: true,
    });
    return {
      driverId,
      commissionPercent: commissionPercent(),
      ...totalsOf(row),
    };
  },

  // GET /earnings/drivers (admin): the balance of every driver, the biggest first
  drivers: async () => {
    await earningService.sync(null);
    const rows = await DriverEarnings.findAll({
      attributes: ["driverId", ...sums],
      group: ["driverId"],
      raw: true,
    });
    const names = await Drivers.findAll({
      where: { id: rows.map((r) => r.driverId) },
      attributes: ["id", "firstname", "lastname"],
      paranoid: false,
    });
    const nameOf = new Map(
      names.map((d) => [d.id, `${d.firstname} ${d.lastname}`]),
    );

    const list = rows
      .map((r) => ({
        driverId: r.driverId,
        name: nameOf.get(r.driverId) || null,
        ...totalsOf(r),
      }))
      .sort((a, b) => b.balance - a.balance || a.driverId - b.driverId);
    const total = list.reduce(
      (sum, d) => ({
        trips: sum.trips + d.trips,
        gross: money(sum.gross + d.gross),
        commission: money(sum.commission + d.commission),
        settled: money(sum.settled + d.settled),
        balance: money(sum.balance + d.balance),
      }),
      { trips: 0, gross: 0, commission: 0, settled: 0, balance: 0 },
    );
    return { commissionPercent: commissionPercent(), drivers: list, total };
  },
};

module.exports = earningService;
