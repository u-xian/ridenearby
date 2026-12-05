const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const profileController = require("../controllers/profileController");

const profilesRoute = express.Router();

profilesRoute.get(
  "/profiles",
  [auth, profileCheck.allow(1)],
  profileController.list,
);

profilesRoute.get(
  "/profiles/:profileId",
  [auth, profileCheck.allow(1)],
  profileController.listById,
);

profilesRoute.post(
  "/profiles",
  [auth, profileCheck.allow(1)],
  profileController.create,
);

profilesRoute.put(
  "/profiles/:profileId",
  [auth, profileCheck.allow(1)],
  profileController.update,
);

profilesRoute.delete(
  "/profiles/:profileId",
  [auth, profileCheck.allow(1)],
  profileController.delete,
);

module.exports = profilesRoute;
