"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class PromoRedemptions extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      PromoRedemptions.belongsTo(models.PromoCodes, {
        foreignKey: "promoId",
        as: "promo",
      });
      PromoRedemptions.belongsTo(models.Trips, {
        foreignKey: "tripId",
        as: "trip",
      });
    }
  }
  PromoRedemptions.init(
    {
      promoId: DataTypes.INTEGER,
      tripId: DataTypes.INTEGER,
      riderId: DataTypes.INTEGER,
      fareBefore: DataTypes.DECIMAL(10, 2),
      discount: DataTypes.DECIMAL(10, 2),
      fareAfter: DataTypes.DECIMAL(10, 2),
    },
    {
      sequelize,
      modelName: "PromoRedemptions",
    },
  );
  return PromoRedemptions;
};
