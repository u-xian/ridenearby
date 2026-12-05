"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("TripOffers", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      tripId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      driverId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Drivers", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      status: {
        allowNull: false,
        type: Sequelize.STRING(10),
        defaultValue: "pending",
      },
      distanceKm: {
        type: Sequelize.DECIMAL(10, 2),
      },
      expiresAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      respondedAt: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex("TripOffers", ["tripId", "driverId"], {
      unique: true,
      name: "trip_offers_trip_driver_unique",
    });
    await queryInterface.addIndex("TripOffers", ["driverId", "status"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("TripOffers");
  },
};
