const express = require("express");
const auth = require("../middleware/auth");
const profileCheck = require("../middleware/profileCheck");
const ridersCrontroller = require("../controllers/ridersController");

const ridersRoute = express.Router();

ridersRoute.get(
  "/riders",
  [auth, profileCheck.allow(1)],
  ridersCrontroller.list,
);

ridersRoute.get(
  "/riders/closedriver/:riderId",
  [auth, profileCheck.allow(1, 3)],
  ridersCrontroller.listClosestDriverByRiderID,
);

ridersRoute.get(
  "/riders/:riderId",
  [auth, profileCheck.allow(1, 3)],
  ridersCrontroller.listById,
);

ridersRoute.post(
  "/riders",
  [auth, profileCheck.allow(1)],
  ridersCrontroller.create,
);

ridersRoute.put(
  "/riders/:riderId",
  [auth, profileCheck.allow(1, 3)],
  ridersCrontroller.update,
);

ridersRoute.delete(
  "/riders/:riderId",
  [auth, profileCheck.allow(1)],
  ridersCrontroller.delete,
);

module.exports = ridersRoute;
