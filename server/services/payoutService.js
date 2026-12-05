const { sequelize, Drivers, DriverEarnings, Payouts } = require("../models");
const { viewerOf } = require("../common/viewer");
const earningService = require("./earningService");
const {
  getPage,
  getDateRange,
  toId,
  envNumber,
} = require("../common/queryHelpers");
const { money, cents } = require("../common/money");
const AppError = require("../utils/AppError");

// A payout is money the company gives to a driver: what the earnings say it owes.
// The admin sends the money (MoMo, bank, cash) and records it here, so every
// transfer has a record. The payout is counted against the oldest earnings first.
//
//   MIN_PAYOUT=10   the smallest payout (10 by default)

const minPayout = () => envNumber("MIN_PAYOUT", 10);

const payoutService = {
  // POST /payouts (admin)
  create: async (user, value) => {
    const viewer = await viewerOf(user);
    if (!viewer.admin)
      throw new AppError(403, "Only an admin can make a payout");
    if (!(await Drivers.findByPk(value.driverId)))
      throw new AppError(404, "driver not found");

    // the earnings are up to date before the balance is read
    await earningService.sync(value.driverId);

    return sequelize.transaction(async (t) => {
      // the driver row is locked: two payouts for the same driver wait for each other
      await Drivers.findByPk(value.driverId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const earnings = await DriverEarnings.findAll({
        where: { driverId: value.driverId },
        order: [["id", "ASC"]],
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      const balance = money(
        earnings.reduce(
          (sum, e) => sum + Number(e.netAmount) - Number(e.settledAmount),
          0,
        ),
      );
      if (balance <= 0)
        throw new AppError(
          409,
          balance < 0
            ? `The driver owes ${(-balance).toFixed(2)}, there is nothing to pay`
            : "The balance of this driver is 0",
        );

      const amount = value.amount === undefined ? balance : money(value.amount);
      if (cents(amount) > cents(balance))
        throw new AppError(
          400,
          `amount cannot be more than the balance (${balance.toFixed(2)})`,
        );
      if (cents(amount) < cents(minPayout()))
        throw new AppError(
          400,
          `amount cannot be less than ${minPayout().toFixed(2)}`,
        );

      // the amount is counted against the earnings that are still owed, oldest first
      let left = amount;
      for (const earning of earnings) {
        if (left <= 0) break;
        const owed = money(
          Number(earning.netAmount) - Number(earning.settledAmount),
        );
        if (owed <= 0) continue;
        const take = Math.min(owed, left);
        await earning.update(
          { settledAmount: money(Number(earning.settledAmount) + take) },
          { transaction: t },
        );
        left = money(left - take);
      }

      const payout = await Payouts.create(
        {
          driverId: value.driverId,
          amount,
          method: value.method,
          reference: value.reference || null,
          note: value.note || null,
          createdBy: user.userid,
        },
        { transaction: t },
      );
      return { ...payout.toJSON(), balanceAfter: money(balance - amount) };
    });
  },

  // GET /payouts?driverId=&from=&to=&page=  (a driver sees only his own)
  list: async (user, query) => {
    const viewer = await viewerOf(user);
    const where = {};
    if (viewer.driver) where.driverId = viewer.driver.id;
    else if (viewer.admin) {
      if (query.driverId) where.driverId = toId(query.driverId, "driverId");
    } else throw new AppError(403, "This login is not linked to a driver");
    const range = getDateRange(query);
    if (Reflect.ownKeys(range).length > 0) where.createdAt = range;

    const { page, pageSize, limit, offset } = getPage(query);
    const { rows, count } = await Payouts.findAndCountAll({
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });
    const paid = await Payouts.sum("amount", { where });
    return { data: rows, page, pageSize, total: count, paid: money(paid) };
  },

  // GET /payouts/:payoutId
  get: async (user, id) => {
    const viewer = await viewerOf(user);
    const payout = await Payouts.findByPk(toId(id, "payoutId"));
    if (!payout) throw new AppError(404, "payout not found");
    if (
      !viewer.admin &&
      !(viewer.driver && viewer.driver.id === payout.driverId)
    )
      throw new AppError(403, "This is not your payout");
    return payout;
  },
};

module.exports = payoutService;
