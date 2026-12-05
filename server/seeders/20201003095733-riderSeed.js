"use strict";

const { faker } = require("@faker-js/faker");

const HOTSPOT = [45.5, -73.6]; // test area where several people are close together
const FAR_AREA = [46.8, -71.2]; // another area, about 200 km away

function point(center, radiusKm) {
  const [lat, lon] = faker.location.nearbyGPSCoordinate({
    origin: center,
    radius: radiusKm,
    isMetric: true, // the radius is in km
  });
  return { latitude: lat, longitude: lon };
}

module.exports = {
  up: async (queryInterface, Sequelize) => {
    faker.seed(2026); // same data on every run
    const now = new Date();
    const riders = [];

    for (let i = 0; i < 15; i++) {
      const nearHotspot = i < 5; // the first 5 riders  are in  hotspot
      riders.push({
        firstname: faker.person.firstName(),
        lastname: faker.person.lastName(),
        phonenumber: faker.phone.number(),
        ...point(nearHotspot ? HOTSPOT : FAR_AREA, nearHotspot ? 2 : 25),
        createdAt: now,
        updatedAt: now,
      });
    }
    return await queryInterface.bulkInsert("Riders", riders);
  },

  down: async (queryInterface, Sequelize) => {
    return await queryInterface.bulkDelete("Riders", null, {});
  },
};
