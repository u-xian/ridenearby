const rideService = require("../services/rideService");
const dispatchService = require("../services/dispatchService");
const {
  validateRequest,
  validateFinish,
  validateCancel,
} = require("../common/rides");
const AppError = require("../utils/AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const ridesController = {
  request: async (req, res) => {
    const { error, value } = validateRequest(req.body);
    check(error);
    res.status(201).json(await rideService.request(req.user, value));
  },

  list: async (req, res) => {
    res.status(200).json(await rideService.list(req.query));
  },

  mine: async (req, res) => {
    res.status(200).json(await rideService.mine(req.user, req.query));
  },

  currentOffer: async (req, res) => {
    res.status(200).json({ data: await rideService.currentOffer(req.user) });
  },

  listById: async (req, res) => {
    res.status(200).json(await rideService.get(req.user, req.params.tripId));
  },

  events: async (req, res) => {
    res.status(200).json(await rideService.events(req.user, req.params.tripId));
  },

  accept: async (req, res) => {
    res.status(200).json(await rideService.accept(req.user, req.params.tripId));
  },

  decline: async (req, res) => {
    res
      .status(200)
      .json(await rideService.decline(req.user, req.params.tripId));
  },

  arrived: async (req, res) => {
    res
      .status(200)
      .json(await rideService.arrived(req.user, req.params.tripId));
  },

  start: async (req, res) => {
    res.status(200).json(await rideService.start(req.user, req.params.tripId));
  },

  finish: async (req, res) => {
    const { error, value } = validateFinish(req.body);
    check(error);
    res
      .status(200)
      .json(await rideService.finish(req.user, req.params.tripId, value));
  },

  cancel: async (req, res) => {
    const { error, value } = validateCancel(req.body);
    check(error);
    res
      .status(200)
      .json(await rideService.cancel(req.user, req.params.tripId, value));
  },

  sweep: async (req, res) => {
    res.status(200).json({ data: await dispatchService.sweep() });
  },
};

module.exports = ridesController;
