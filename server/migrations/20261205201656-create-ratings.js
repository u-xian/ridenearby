"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Ratings", {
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
      fromRole: {
        allowNull: false,
        type: Sequelize.STRING(10),
      },
      riderId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      driverId: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      score: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      comment: {
        type: Sequelize.STRING(500),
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

    await queryInterface.addIndex("Ratings", ["tripId", "fromRole"], {
      unique: true,
      name: "ratings_trip_role_unique",
    });
    await queryInterface.addIndex("Ratings", ["driverId", "fromRole"]);
    await queryInterface.addIndex("Ratings", ["riderId", "fromRole"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("Ratings");
  },
};
