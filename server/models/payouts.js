"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Payouts extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Payouts.belongsTo(models.Drivers, {
        foreignKey: "driverId",
        as: "driver",
      });
    }
  }
  Payouts.init(
    {
      driverId: DataTypes.INTEGER,
      amount: DataTypes.DECIMAL(10, 2),
      method: DataTypes.STRING,
      reference: DataTypes.STRING,
      note: DataTypes.STRING,
      createdBy: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "Payouts",
    },
  );
  return Payouts;
};

function validatePayout(body) {
  const schema = Joi.object({
    driverId: Joi.number().integer().min(1).required(),
    amount: Joi.number().positive().precision(2),
    method: Joi.string().valid("momo", "bank", "cash").required(),
    reference: Joi.string().min(2).max(100),
    note: Joi.string().min(2).max(255),
  });
  return schema.validate(body || {});
}

module.exports.validate = validatePayout;
