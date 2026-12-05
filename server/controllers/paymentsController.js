const ridePaymentService = require("../services/ridePaymentService");
const { validate, validateRefund } = require("../models/payments");
const AppError = require("../utils/AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const paymentsController = {
  pay: async (req, res) => {
    const { error, value } = validate(req.body);
    check(error);
    res
      .status(201)
      .json(await ridePaymentService.pay(req.user, req.params.tripId, value));
  },

  forTrip: async (req, res) => {
    res
      .status(200)
      .json(await ridePaymentService.forTrip(req.user, req.params.tripId));
  },

  receipt: async (req, res) => {
    res
      .status(200)
      .json(await ridePaymentService.receipt(req.user, req.params.tripId));
  },

  refund: async (req, res) => {
    const { error, value } = validateRefund(req.body);
    check(error);
    res
      .status(200)
      .json(
        await ridePaymentService.refund(req.user, req.params.tripId, value),
      );
  },

  list: async (req, res) => {
    res.status(200).json(await ridePaymentService.list(req.query));
  },

  summary: async (req, res) => {
    res.status(200).json(await ridePaymentService.summary(req.query));
  },

  listById: async (req, res) => {
    res.status(200).json(await ridePaymentService.get(req.params.paymentId));
  },
};

module.exports = paymentsController;
