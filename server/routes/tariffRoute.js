const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const tariffsController = require("../controllers/tariffsController");

const tariffsRoute = express.Router();

tariffsRoute.get(
  "/tariffs",
  [auth, profileCheck.allow(1, 2, 3)],
  tariffsController.list,
);

tariffsRoute.get(
  "/tariffs/:tariffId",
  [auth, profileCheck.allow(1, 2, 3)],
  tariffsController.listById,
);

tariffsRoute.post(
  "/tariffs",
  [auth, profileCheck.allow(1)],
  tariffsController.create,
);

tariffsRoute.put(
  "/tariffs/:tariffId",
  [auth, profileCheck.allow(1)],
  tariffsController.update,
);

tariffsRoute.delete(
  "/tariffs/:tariffId",
  [auth, profileCheck.allow(1)],
  tariffsController.delete,
);

module.exports = tariffsRoute;
