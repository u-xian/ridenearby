const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const driversCrontroller = require("../controllers/driversController");

const driversRoute = express.Router();

driversRoute.get(
  "/drivers",
  [auth, profileCheck.allow(1)],
  driversCrontroller.list,
);

driversRoute.get(
  "/drivers/available",
  [auth, profileCheck.allow(1, 3)],
  driversCrontroller.listAvailDrivers,
);

driversRoute.get(
  "/drivers/bylocation",
  [auth, profileCheck.allow(1, 3)],
  driversCrontroller.listDriverByLocation,
);

driversRoute.get(
  "/drivers/:driverId",
  [auth, profileCheck.allow(1, 2, 3)],
  driversCrontroller.listById,
);

driversRoute.post(
  "/drivers",
  [auth, profileCheck.allow(1)],
  driversCrontroller.create,
);

driversRoute.put(
  "/drivers/:driverId",
  [auth, profileCheck.allow(1, 2)],
  driversCrontroller.update,
);

driversRoute.put(
  "/drivers/availability/:driverId",
  [auth, profileCheck.allow(1, 2)],
  driversCrontroller.updateAvailability,
);

driversRoute.delete(
  "/drivers/:driverId",
  [auth, profileCheck.allow(1)],
  driversCrontroller.delete,
);

module.exports = driversRoute;
