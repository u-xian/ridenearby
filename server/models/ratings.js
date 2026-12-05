"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Ratings extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Ratings.belongsTo(models.Trips, { foreignKey: "tripId", as: "trip" });
    }
  }
  Ratings.init(
    {
      tripId: DataTypes.INTEGER,
      fromRole: DataTypes.STRING,
      riderId: DataTypes.INTEGER,
      driverId: DataTypes.INTEGER,
      score: DataTypes.INTEGER,
      comment: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: "Ratings",
    },
  );
  return Ratings;
};

function validateRating(body) {
  const schema = Joi.object({
    score: Joi.number().integer().min(1).max(5).required(),
    comment: Joi.string()
      .trim()
      .min(2)
      .max(500)
      .when("score", { is: Joi.number().max(2), then: Joi.required() }),
  });
  return schema.validate(body || {});
}

module.exports.validate = validateRating;
