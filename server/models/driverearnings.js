"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class DriverEarnings extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      DriverEarnings.belongsTo(models.Drivers, {
        foreignKey: "driverId",
        as: "driver",
      });
      DriverEarnings.belongsTo(models.Trips, {
        foreignKey: "tripId",
        as: "trip",
      });
      DriverEarnings.belongsTo(models.Payments, {
        foreignKey: "paymentId",
        as: "payment",
      });
    }
  }
  DriverEarnings.init(
    {
      driverId: DataTypes.INTEGER,
      tripId: DataTypes.INTEGER,
      paymentId: DataTypes.INTEGER,
      method: DataTypes.STRING,
      gross: DataTypes.DECIMAL(10, 2),
      refunded: DataTypes.DECIMAL(10, 2),
      commissionPercent: DataTypes.DECIMAL(5, 2),
      commission: DataTypes.DECIMAL(10, 2),
      driverAmount: DataTypes.DECIMAL(10, 2),
      cashHeld: DataTypes.DECIMAL(10, 2),
      netAmount: DataTypes.DECIMAL(10, 2),
      settledAmount: DataTypes.DECIMAL(10, 2),
    },
    {
      sequelize,
      modelName: "DriverEarnings",
    },
  );
  return DriverEarnings;
};
