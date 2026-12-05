"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class PromoCodes extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      PromoCodes.hasMany(models.PromoRedemptions, {
        foreignKey: "promoId",
        as: "redemptions",
      });
    }
  }
  PromoCodes.init(
    {
      code: DataTypes.STRING,
      description: DataTypes.STRING,
      type: DataTypes.STRING,
      value: DataTypes.DECIMAL(10, 2),
      maxDiscount: DataTypes.DECIMAL(10, 2),
      minFare: DataTypes.DECIMAL(10, 2),
      startsAt: DataTypes.DATE,
      expiresAt: DataTypes.DATE,
      maxUses: DataTypes.INTEGER,
      maxUsesPerRider: DataTypes.INTEGER,
      usedCount: DataTypes.INTEGER,
      isActive: DataTypes.BOOLEAN,
      createdBy: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "PromoCodes",
    },
  );
  return PromoCodes;
};

const code = Joi.string()
  .trim()
  .pattern(/^[A-Za-z0-9]{4,20}$/)
  .messages({
    "string.pattern.base": "code must be 4 to 20 letters or digits",
  });

// POST /promos (admin)
//   percent: value is 1 to 100, maxDiscount may limit it
//   fixed:   value is an amount, no maxDiscount
function validatePromo(body) {
  const schema = Joi.object({
    code: code.required(),
    description: Joi.string().max(255).allow("", null),
    type: Joi.string().valid("percent", "fixed").required(),
    value: Joi.number()
      .positive()
      .precision(2)
      .required()
      .when("type", { is: "percent", then: Joi.number().max(100) }),
    maxDiscount: Joi.number().positive().precision(2).when("type", {
      is: "fixed",
      then: Joi.forbidden(),
    }),
    minFare: Joi.number().min(0).precision(2),
    startsAt: Joi.date(),
    expiresAt: Joi.date(),
    maxUses: Joi.number().integer().min(1),
    maxUsesPerRider: Joi.number().integer().min(1),
  });
  return schema.validate(body || {});
}

// PUT /promos/:promoId (admin). The code, the type and the value never change:
// riders already got discounts with them. To change them, make a new code.
function validatePromoUpdate(body) {
  const schema = Joi.object({
    description: Joi.string().max(255).allow("", null),
    isActive: Joi.boolean(),
    maxDiscount: Joi.number().positive().precision(2).allow(null),
    minFare: Joi.number().min(0).precision(2),
    startsAt: Joi.date().allow(null),
    expiresAt: Joi.date().allow(null),
    maxUses: Joi.number().integer().min(1).allow(null),
    maxUsesPerRider: Joi.number().integer().min(1),
  }).min(1);
  return schema.validate(body || {});
}

// POST /rides/:tripId/promo
function validateApply(body) {
  return Joi.object({ code: code.required() }).validate(body || {});
}

module.exports.validate = validatePromo;
module.exports.validatePromoUpdate = validatePromoUpdate;
module.exports.validateApply = validateApply;
