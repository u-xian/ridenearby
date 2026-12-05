"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Payments extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Payments.belongsTo(models.Trips, { foreignKey: "tripId", as: "trip" });
      Payments.hasMany(models.Refunds, {
        foreignKey: "paymentId",
        as: "refunds",
      });
    }
  }
  Payments.init(
    {
      tripId: DataTypes.INTEGER,
      riderId: DataTypes.INTEGER,
      method: DataTypes.STRING,
      provider: DataTypes.STRING,
      amount: DataTypes.DECIMAL(10, 2),
      currency: DataTypes.STRING,
      status: DataTypes.STRING,
      reference: DataTypes.STRING,
      phone: DataTypes.STRING,
      failureReason: DataTypes.STRING,
      paidAt: DataTypes.DATE,
      refundedAmount: DataTypes.DECIMAL(10, 2),
      createdBy: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "Payments",
    },
  );
  return Payments;
};

// POST /rides/:tripId/pay
//   card: paymentMethod is the id made by the app with Stripe (pm_card_visa in test mode)
//   momo: phone is the number that is asked to approve the payment
//   cash: nothing else
function validatePay(body) {
  const schema = Joi.object({
    method: Joi.string().valid("card", "momo", "cash").required(),
    paymentMethod: Joi.string().min(3).max(100).when("method", {
      is: "card",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    phone: Joi.string()
      .pattern(/^[0-9]{8,15}$/)
      .messages({
        "string.pattern.base":
          "phone must be 8 to 15 digits, with the country code",
      })
      .when("method", {
        is: "momo",
        then: Joi.required(),
        otherwise: Joi.forbidden(),
      }),
  });
  return schema.validate(body || {});
}

// POST /rides/:tripId/refund. Without an amount, what is left is refunded.
function validateRefund(body) {
  const schema = Joi.object({
    amount: Joi.number().positive().precision(2),
    reason: Joi.string().min(2).max(255).required(),
  });
  return schema.validate(body || {});
}

module.exports.validate = validatePay;
module.exports.validateRefund = validateRefund;
