"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("TripEvents", {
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
      type: {
        allowNull: false,
        type: Sequelize.STRING(20),
      },
      fromStatus: {
        type: Sequelize.STRING(20),
      },
      toStatus: {
        type: Sequelize.STRING(20),
      },
      actorUserId: {
        type: Sequelize.INTEGER,
      },
      note: {
        type: Sequelize.STRING(255),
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

    await queryInterface.addIndex("TripEvents", ["tripId"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("TripEvents");
  },
};
