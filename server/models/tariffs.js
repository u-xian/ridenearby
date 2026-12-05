"use strict";

const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Tariffs extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Tariffs.init(
    {
      name: DataTypes.STRING,
      tariff_starttime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      tariff_endtime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      per_km_rate: DataTypes.DECIMAL(10, 2),
      currency: DataTypes.STRING(3),
      is_active: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: "Tariffs",
    },
  );
  return Tariffs;
};

function validateTariff(tariff) {
  const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
  const schema = Joi.object({
    name: Joi.string().min(2).max(50).required(),
    tariff_starttime: Joi.string().pattern(TIME_PATTERN).required(),
    tariff_endtime: Joi.string()
      .pattern(TIME_PATTERN)
      .invalid(Joi.ref("tariff_starttime"))
      .required(),
    per_km_rate: Joi.number().precision(2).positive().min(0).required(),
    currency: Joi.string().min(3).max(3).required(),
    is_active: Joi.boolean(),
  });

  return schema.validate(tariff);
}

module.exports.validate = validateTariff;
