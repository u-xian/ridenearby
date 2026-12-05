const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const tripsCrontroller = require("../controllers/tripsController");

const tripsRoute = express.Router();

tripsRoute.get("/trips", [auth, profileCheck.allow(1)], tripsCrontroller.list);

tripsRoute.get(
  "/trips/activetrips",
  [auth, profileCheck.allow(1)],
  tripsCrontroller.listActiveTrips,
);

tripsRoute.get(
  "/trips/:tripId",
  [auth, profileCheck.allow(1, 2, 3)],
  tripsCrontroller.listById,
);

tripsRoute.post(
  "/trips",
  [auth, profileCheck.allow(1, 3)],
  tripsCrontroller.create,
);

tripsRoute.put(
  "/trips/:tripId",
  [auth, profileCheck.allow(1, 2)],
  tripsCrontroller.completeTrip,
);

tripsRoute.put(
  "/tripstatus/:tripId",
  [auth, profileCheck.allow(1, 2, 3)],
  tripsCrontroller.updateTripStatus,
);

tripsRoute.delete(
  "/trips/:tripId",
  [auth, profileCheck.allow(1)],
  tripsCrontroller.delete,
);

module.exports = tripsRoute;
