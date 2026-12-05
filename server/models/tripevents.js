"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class TripEvents extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      TripEvents.belongsTo(models.Trips, { foreignKey: "tripId", as: "trip" });
    }
  }
  TripEvents.init(
    {
      tripId: DataTypes.INTEGER,
      type: DataTypes.STRING,
      fromStatus: DataTypes.STRING,
      toStatus: DataTypes.STRING,
      actorUserId: DataTypes.INTEGER,
      note: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: "TripEvents",
    },
  );
  return TripEvents;
};
