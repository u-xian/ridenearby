"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const profiles = [];
    profiles.push(
      {
        profilename: "Admin",
        description: "Administration",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        profilename: "Driver",
        description: "Responsable to drive the passengers",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        profilename: "Riders",
        description: "Passengers",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );
    return await queryInterface.bulkInsert("Profiles", profiles);
  },

  down: async (queryInterface, Sequelize) => {
    return await queryInterface.bulkDelete("Profiles", null, {});
  },
};
