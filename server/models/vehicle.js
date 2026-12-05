"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Vehicle extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Vehicle.belongsTo(models.Drivers, { foreignKey: "driverId" });
    }
  }
  Vehicle.init(
    {
      driverId: DataTypes.INTEGER,
      make: DataTypes.STRING,
      model: DataTypes.STRING,
      year: DataTypes.INTEGER,
      plateNumber: DataTypes.STRING,
      color: DataTypes.STRING,
      seats: DataTypes.INTEGER,
      vehicleType: DataTypes.STRING,
      isActive: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: "Vehicle",
    },
  );
  return Vehicle;
};

function validateVehicle(vehicle) {
  const schema = Joi.object({
    make: Joi.string().min(2).max(50).required(),
    model: Joi.string().min(2).max(255).required(),
    year: Joi.number().min(4).max(4).required(),
    plateNumber: Joi.string().min(2).max(50).required(),
    color: Joi.string().min(2).max(50).required(),
    seats: Joi.number().min(2).max(50).required(),
    vehicleType: Joi.string().min(2).max(50).required(),
  });
  return schema.validate(vehicle);
}
module.exports.validate = validateVehicle;
