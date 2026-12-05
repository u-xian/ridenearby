"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Refunds extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Refunds.belongsTo(models.Payments, {
        foreignKey: "paymentId",
        as: "payment",
      });
    }
  }
  Refunds.init(
    {
      paymentId: DataTypes.INTEGER,
      amount: DataTypes.DECIMAL(10, 2),
      reason: DataTypes.STRING,
      reference: DataTypes.STRING,
      status: DataTypes.STRING,
      createdBy: DataTypes.INTEGER,
    },
    {
      sequelize,
      modelName: "Refunds",
    },
  );
  return Refunds;
};
