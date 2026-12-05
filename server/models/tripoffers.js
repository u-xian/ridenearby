"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class TripOffers extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      TripOffers.belongsTo(models.Trips, { foreignKey: "tripId", as: "trip" });
      TripOffers.belongsTo(models.Drivers, {
        foreignKey: "driverId",
        as: "driver",
      });
    }
  }
  TripOffers.init(
    {
      tripId: DataTypes.INTEGER,
      driverId: DataTypes.INTEGER,
      status: DataTypes.STRING,
      distanceKm: DataTypes.DECIMAL(10, 2),
      expiresAt: DataTypes.DATE,
      respondedAt: DataTypes.DATE,
    },
    {
      sequelize,
      modelName: "TripOffers",
    },
  );
  return TripOffers;
};
