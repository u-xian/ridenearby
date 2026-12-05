const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const promos = require("../controllers/promosController");

const promosRoute = express.Router();

// Profiles: 1 admin, 2 driver, 3 rider.
const admin = [auth, profileCheck.allow(1)];
const rider = [auth, profileCheck.allow(3)];

// Admin: the codes
promosRoute.post("/promos", admin, promos.create);
promosRoute.get("/promos", admin, promos.list);

// "preview" comes before :promoId, or it would be taken as an id
promosRoute.get("/promos/preview", rider, promos.preview);
promosRoute.get("/promos/:promoId", admin, promos.listById);
promosRoute.put("/promos/:promoId", admin, promos.update);

// The rider gives a code for a finished trip, before paying
promosRoute.post("/rides/:tripId/promo", rider, promos.apply);

module.exports = promosRoute;
