"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
const generateInvoiceNumber = require("../common/generateInvoiceNumber");

module.exports = (sequelize, DataTypes) => {
  class Trips extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Trips.hasMany(models.TripOffers, { foreignKey: "tripId", as: "offers" });
      Trips.hasMany(models.TripEvents, { foreignKey: "tripId", as: "events" });
    }
  }
  Trips.init(
    {
      invoicenumber: DataTypes.STRING,
      driverId: DataTypes.INTEGER,
      riderId: DataTypes.INTEGER,
      trip_status: DataTypes.STRING,
      trip_starttime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      trip_endtime: {
        type: DataTypes.TIME,
        allowNull: true,
      },
      complete_distance: DataTypes.DECIMAL(10, 2),
      total_amount: DataTypes.DECIMAL(10, 2),
      paymentMethod: DataTypes.STRING,
      paymentStatus: DataTypes.STRING,
      pickupLatitude: DataTypes.DOUBLE,
      pickupLongitude: DataTypes.DOUBLE,
      dropoffLatitude: DataTypes.DOUBLE,
      dropoffLongitude: DataTypes.DOUBLE,
      requestedAt: DataTypes.DATE,
      acceptedAt: DataTypes.DATE,
      arrivedAt: DataTypes.DATE,
      startedAt: DataTypes.DATE,
      finishedAt: DataTypes.DATE,
      cancelledAt: DataTypes.DATE,
      cancelledBy: DataTypes.STRING,
      cancelReason: DataTypes.STRING,
      cancellationFee: DataTypes.DECIMAL(10, 2),
      dispatchAttempts: DataTypes.INTEGER,
      paymentReference: DataTypes.STRING,
      paidAt: DataTypes.DATE,
      deletedAt: DataTypes.DATE,
    },
    {
      sequelize,
      modelName: "Trips",
      hooks: {
        beforeCreate: (trip) => {
          trip.invoicenumber = generateInvoiceNumber();
        },
      },
    },
  );
  return Trips;
};

function validateTrip(trip) {
  const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
  const schema = Joi.object({
    driverId: Joi.number().integer().required(),
    riderId: Joi.number().integer().required(),
    trip_status: Joi.string().min(2).max(50),
    trip_starttime: Joi.string().pattern(TIME_PATTERN),
    trip_endtime: Joi.string().pattern(TIME_PATTERN),
    complete_distance: Joi.number(),
    total_amount: Joi.number(),
    paymentMethod: Joi.string().min(2).max(50),
  });

  return schema.validate(trip);
}

module.exports.validate = validateTrip;
