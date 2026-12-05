const fs = require("fs");
const path = require("path");
const router = require("express").Router();

// Welcome message
router.get("/", (req, res) =>
  res.status(200).json({ message: "Welcome to the RideNearby Backend API" }),
);

// Mount every file that ends with Route.js
fs.readdirSync(__dirname)
  .filter((file) => file !== "index.js" && file.endsWith("Route.js"))
  .forEach((file) => {
    router.use(require(path.join(__dirname, file)));
  });

module.exports = router;
