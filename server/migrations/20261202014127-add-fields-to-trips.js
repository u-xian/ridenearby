"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const add = (name, type) => queryInterface.addColumn("Trips", name, type);

    await add("pickupLatitude", { type: Sequelize.DOUBLE });
    await add("pickupLongitude", { type: Sequelize.DOUBLE });
    await add("dropoffLatitude", { type: Sequelize.DOUBLE });
    await add("dropoffLongitude", { type: Sequelize.DOUBLE });

    await add("requestedAt", { type: Sequelize.DATE });
    await add("acceptedAt", { type: Sequelize.DATE });
    await add("arrivedAt", { type: Sequelize.DATE });
    await add("startedAt", { type: Sequelize.DATE });
    await add("finishedAt", { type: Sequelize.DATE });
    await add("cancelledAt", { type: Sequelize.DATE });

    // rider, driver, admin or system
    await add("cancelledBy", { type: Sequelize.STRING(10) });
    await add("cancelReason", { type: Sequelize.STRING(255) });
    await add("cancellationFee", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });
    // how many drivers were offered the trip
    await add("dispatchAttempts", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.addIndex("Trips", ["trip_status"]);
    await queryInterface.addIndex("Trips", ["riderId"]);
    await queryInterface.addIndex("Trips", ["driverId"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex("Trips", ["driverId"]);
    await queryInterface.removeIndex("Trips", ["riderId"]);
    await queryInterface.removeIndex("Trips", ["trip_status"]);
    for (const name of [
      "dispatchAttempts",
      "cancellationFee",
      "cancelReason",
      "cancelledBy",
      "cancelledAt",
      "finishedAt",
      "startedAt",
      "arrivedAt",
      "acceptedAt",
      "requestedAt",
      "dropoffLongitude",
      "dropoffLatitude",
      "pickupLongitude",
      "pickupLatitude",
    ])
      await queryInterface.removeColumn("Trips", name);
  },
};
