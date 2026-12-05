const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const rides = require("../controllers/ridesController");

const ridesRoute = express.Router();

const admin = [auth, profileCheck.allow(1)];
const driver = [auth, profileCheck.allow(2)];
const rider = [auth, profileCheck.allow(1, 3)];
const everyone = [auth, profileCheck.allow(1, 2, 3)];

ridesRoute.post("/rides", rider, rides.request);
ridesRoute.get("/rides", admin, rides.list);

ridesRoute.get("/rides/mine", [auth, profileCheck.allow(2, 3)], rides.mine);
ridesRoute.get("/rides/offers/current", driver, rides.currentOffer);
ridesRoute.post("/rides/dispatch/sweep", admin, rides.sweep);

ridesRoute.get("/rides/:tripId", everyone, rides.listById);
ridesRoute.get("/rides/:tripId/events", everyone, rides.events);
ridesRoute.post("/rides/:tripId/accept", driver, rides.accept);
ridesRoute.post("/rides/:tripId/decline", driver, rides.decline);
ridesRoute.post("/rides/:tripId/arrived", driver, rides.arrived);
ridesRoute.post("/rides/:tripId/start", driver, rides.start);
ridesRoute.post("/rides/:tripId/finish", driver, rides.finish);
ridesRoute.post("/rides/:tripId/cancel", everyone, rides.cancel);

module.exports = ridesRoute;
