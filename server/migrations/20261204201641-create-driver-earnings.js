"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("DriverEarnings", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      driverId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Drivers", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      tripId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      paymentId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Payments", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      method: {
        allowNull: false,
        type: Sequelize.STRING,
      },
      gross: {
        type: Sequelize.DECIMAL(10, 2),
      },
      refunded: {
        type: Sequelize.DECIMAL(10, 2),
      },
      commissionPercent: {
        allowNull: false,
        type: Sequelize.DECIMAL(5, 2),
      },
      commission: {
        type: Sequelize.DECIMAL(10, 2),
      },
      driverAmount: {
        type: Sequelize.DECIMAL(10, 2),
      },
      cashHeld: {
        type: Sequelize.DECIMAL(10, 2),
      },
      netAmount: {
        allowNull: false,
        type: Sequelize.DECIMAL(10, 2),
      },
      settledAmount: {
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

    await queryInterface.addIndex("DriverEarnings", ["paymentId"], {
      unique: true,
      name: "driver_earnings_payment_unique",
    });
    await queryInterface.addIndex("DriverEarnings", ["driverId"]);
    await queryInterface.addIndex("DriverEarnings", ["createdAt"]);
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("DriverEarnings");
  },
};
