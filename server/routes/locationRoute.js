const router = require("express").Router();
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const location = require("../controllers/locationController");

router.put(
  "/drivers/:driverId/location",
  auth,
  profileCheck.allow(1, 2),
  location.updateDriverLocation,
);

router.get(
  "/riders/:riderId/closest-drivers",
  auth,
  profileCheck.allow(2, 3),
  location.closestDrivers,
);

module.exports = router;
