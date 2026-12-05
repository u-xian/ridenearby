const Joi = require("joi");
const { Op } = require("sequelize");
const { Drivers, Riders } = require("../models");
const { findClosestDrivers } = require("../common/geo");
const AppError = require("../utils/AppError");

const MAX_AGE_MINUTES = 2; // a driver position older than this is ignored

const locationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
});

const locationController = {
  // PUT /drivers/:driverId/location
  updateDriverLocation: async (req, res) => {
    const { error, value } = locationSchema.validate(req.body || {}, {
      stripUnknown: true,
    });
    if (error) throw new AppError(400, error.details[0].message);

    const driver = await Drivers.findByPk(req.params.driverId);
    if (!driver) throw new AppError(404, "Driver not found");

    await driver.update({
      latitude: value.latitude,
      longitude: value.longitude,
      locationUpdatedAt: new Date(),
    });

    res.status(200).json({
      id: driver.id,
      latitude: driver.latitude,
      longitude: driver.longitude,
      locationUpdatedAt: driver.locationUpdatedAt,
    });
  },

  // GET /riders/:riderId/closest-drivers?limit=5
  closestDrivers: async (req, res) => {
    const rider = await Riders.findByPk(req.params.riderId);
    if (!rider) throw new AppError(404, "Rider not found");
    if (rider.latitude === null || rider.longitude === null) {
      throw new AppError(400, "Rider has no location");
    }

    const limit = Math.min(Number(req.query.limit) || 5, 20);
    const since = new Date(Date.now() - MAX_AGE_MINUTES * 60 * 1000);

    const available = await Drivers.findAll({
      where: { availability: true, locationUpdatedAt: { [Op.gte]: since } },
      include: [
        {
          model: Vehicle,
          as: "vehicles",
          where: { isActive: true },
          required: true,
        },
      ],
    });

    const closest = findClosestDrivers(rider, available, limit);
    if (closest.length === 0) throw new AppError(404, "No driver available");

    res.status(200).json(
      closest.map(({ driver, km }) => ({
        id: driver.id,
        firstname: driver.firstname,
        lastname: driver.lastname,
        latitude: driver.latitude,
        longitude: driver.longitude,
        distance_km: Number(km.toFixed(2)),
      })),
    );
  },
};

module.exports = locationController;
