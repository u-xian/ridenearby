const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const earnings = require("../controllers/earningsController");

const earningsRoute = express.Router();

// Profiles: 1 admin, 2 driver, 3 rider.
const admin = [auth, profileCheck.allow(1)];
const driverOrAdmin = [auth, profileCheck.allow(1, 2)];

// Earnings: a driver sees his own, an admin sees everyone (or one driver with ?driverId=)
earningsRoute.get("/earnings", driverOrAdmin, earnings.list);
earningsRoute.get("/earnings/balance", driverOrAdmin, earnings.balance);
earningsRoute.get("/earnings/drivers", admin, earnings.drivers);

// Payouts
earningsRoute.post("/payouts", admin, earnings.createPayout);
earningsRoute.get("/payouts", driverOrAdmin, earnings.listPayouts);
earningsRoute.get("/payouts/:payoutId", driverOrAdmin, earnings.getPayout);

module.exports = earningsRoute;
