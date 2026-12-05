"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tariffs = [];
    tariffs.push(
      {
        name: "DayTime Tariff",
        tariff_starttime: "07:00",
        tariff_endtime: "23:59",
        per_km_rate: 2.05,
        currency: "CAD",
        is_active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Night Tariff",
        tariff_starttime: "00:00",
        tariff_endtime: "06:59",
        per_km_rate: 2.45,
        currency: "CAD",
        is_active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );
    return await queryInterface.bulkInsert("Tariffs", tariffs);
  },

  down: async (queryInterface, Sequelize) => {
    return await queryInterface.bulkDelete("Tariffs", null, {});
  },
};
