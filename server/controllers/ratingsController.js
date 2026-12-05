const ratingService = require("../services/ratingService");
const { validate } = require("../models/ratings");
const AppError = require("../utils/AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const ratingsController = {
  rate: async (req, res) => {
    const { error, value } = validate(req.body);
    check(error);
    res
      .status(201)
      .json(await ratingService.rate(req.user, req.params.tripId, value));
  },

  forTrip: async (req, res) => {
    res
      .status(200)
      .json(await ratingService.forTrip(req.user, req.params.tripId));
  },

  list: async (req, res) => {
    res.status(200).json(await ratingService.list(req.query));
  },

  driverSummary: async (req, res) => {
    res
      .status(200)
      .json(await ratingService.driverSummary(req.user, req.params.driverId));
  },

  riderSummary: async (req, res) => {
    res
      .status(200)
      .json(await ratingService.riderSummary(req.user, req.params.riderId));
  },

  lowDrivers: async (req, res) => {
    res.status(200).json(await ratingService.lowDrivers(req.query));
  },
};

module.exports = ratingsController;
