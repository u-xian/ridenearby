const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const usersController = require("../controllers/usersController");

const usersRoute = express.Router();

usersRoute.get("/users", [auth, profileCheck.allow(1)], usersController.list);

usersRoute.get(
  "/users/:userId",
  [auth, profileCheck.allow(1, 2, 3)],
  usersController.listById,
);

usersRoute.post(
  "/users",
  [auth, profileCheck.allow(1)],
  usersController.create,
);

usersRoute.put(
  "/users/:userId",
  [auth, profileCheck.allow(1, 2, 3)],
  usersController.update,
);

usersRoute.delete(
  "/users/:userId",
  [auth, profileCheck.allow(1)],
  usersController.delete,
);

module.exports = usersRoute;
