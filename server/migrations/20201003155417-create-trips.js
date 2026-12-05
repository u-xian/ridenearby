"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("Trips", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      invoicenumber: {
        type: Sequelize.STRING,
      },
      driverId: {
        type: Sequelize.INTEGER,
      },
      riderId: {
        type: Sequelize.INTEGER,
      },
      trip_status: {
        type: Sequelize.STRING,
      },
      trip_starttime: Sequelize.TIME,
      trip_endtime: Sequelize.TIME,
      complete_distance: {
        type: Sequelize.DECIMAL(10, 2),
      },
      total_amount: {
        type: Sequelize.DECIMAL(10, 2),
      },
      paymentMethod: {
        type: Sequelize.STRING,
      },
      paymentStatus: Sequelize.STRING,
      paymentReference: Sequelize.STRING,
      paidAt: Sequelize.DATE,
      deletedAt: {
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
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable("Trips");
  },
};
