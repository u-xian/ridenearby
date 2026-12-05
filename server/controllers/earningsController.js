const earningService = require("../services/earningService");
const payoutService = require("../services/payoutService");
const { validate } = require("../models/payouts");
const AppError = require("../utils/AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const earningsController = {
  list: async (req, res) => {
    res.status(200).json(await earningService.list(req.user, req.query));
  },

  balance: async (req, res) => {
    res.status(200).json(await earningService.balance(req.user, req.query));
  },

  drivers: async (req, res) => {
    res.status(200).json(await earningService.drivers());
  },

  createPayout: async (req, res) => {
    const { error, value } = validate(req.body);
    check(error);
    res.status(201).json(await payoutService.create(req.user, value));
  },

  listPayouts: async (req, res) => {
    res.status(200).json(await payoutService.list(req.user, req.query));
  },

  getPayout: async (req, res) => {
    res
      .status(200)
      .json(await payoutService.get(req.user, req.params.payoutId));
  },
};

module.exports = earningsController;
