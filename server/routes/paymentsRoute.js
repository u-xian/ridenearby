const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const payments = require("../controllers/paymentsController");

const paymentsRoute = express.Router();

// Profiles: 1 admin, 2 driver, 3 rider.
const admin = [auth, profileCheck.allow(1)];
const everyone = [auth, profileCheck.allow(1, 2, 3)];

// The payment of one trip. The service checks that the trip is the caller's.
paymentsRoute.post("/rides/:tripId/pay", everyone, payments.pay);
paymentsRoute.get("/rides/:tripId/payments", everyone, payments.forTrip);
paymentsRoute.get("/rides/:tripId/receipt", everyone, payments.receipt);
paymentsRoute.post("/rides/:tripId/refund", admin, payments.refund);

// All payments (admin). "summary" comes before :paymentId.
paymentsRoute.get("/payments", admin, payments.list);
paymentsRoute.get("/payments/summary", admin, payments.summary);
paymentsRoute.get("/payments/:paymentId", admin, payments.listById);

module.exports = paymentsRoute;
