const express = require("express");
const auth = require("../middleware/auth");
const authController = require("../controllers/authController");

const authRoute = express.Router();

authRoute.post("/auth", authController.auth);
authRoute.put(
  "/updateFirstLogin/:userId",
  auth,
  authController.updateFirstLogin,
);

module.exports = authRoute;
