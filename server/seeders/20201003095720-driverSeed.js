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
    const drivers = [];

    for (let i = 0; i < 20; i++) {
      const nearHotspot = i < 8; // the first 8 are close to each other
      drivers.push({
        firstname: faker.person.firstName(),
        lastname: faker.person.lastName(),
        phonenumber: faker.phone.number(),
        availability: i % 4 !== 3, // every 4th driver is not available
        ...point(nearHotspot ? HOTSPOT : FAR_AREA, nearHotspot ? 2 : 25),
        createdAt: now,
        updatedAt: now,
      });
    }
    return await queryInterface.bulkInsert("Drivers", drivers);
  },

  down: async (queryInterface, Sequelize) => {
    return await queryInterface.bulkDelete("Drivers", null, {});
  },
};
