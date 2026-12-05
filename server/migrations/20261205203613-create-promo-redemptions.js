"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("PromoRedemptions", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      promoId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "PromoCodes", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT", // a code that was used is never deleted
      },
      tripId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      riderId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      fareBefore: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      discount: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      fareAfter: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    await queryInterface.addIndex("PromoRedemptions", ["tripId"], {
      unique: true,
      name: "promo_redemptions_trip_unique",
    });
    await queryInterface.addIndex("PromoRedemptions", ["promoId", "riderId"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("PromoRedemptions");
  },
};
