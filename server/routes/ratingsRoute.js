const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const ratings = require("../controllers/ratingsController");

const ratingsRoute = express.Router();

// Profiles: 1 admin, 2 driver, 3 rider.
const admin = [auth, profileCheck.allow(1)];
const everyone = [auth, profileCheck.allow(1, 2, 3)];

// The ratings of one trip. The service checks that the trip is the caller's.
ratingsRoute.post(
  "/rides/:tripId/rating",
  [auth, profileCheck.allow(2, 3)],
  ratings.rate,
);
ratingsRoute.get("/rides/:tripId/ratings", everyone, ratings.forTrip);

// Admin: all ratings, and the drivers with a low average
ratingsRoute.get("/ratings", admin, ratings.list);
ratingsRoute.get("/ratings/drivers", admin, ratings.lowDrivers);

// The average of a driver or of a rider
ratingsRoute.get("/ratings/drivers/:driverId", everyone, ratings.driverSummary);
ratingsRoute.get(
  "/ratings/riders/:riderId",
  [auth, profileCheck.allow(1, 3)],
  ratings.riderSummary,
);

module.exports = ratingsRoute;
