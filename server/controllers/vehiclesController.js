const _ = require("lodash");
const { validate } = require("../models/vehicles");
const Vehicles = require("../models").Vehicles;

const vehiclesController = {
  create: async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    const vehicle = await Vehicles.create(
      _.pick(req.body, [
        "driverId",
        "make",
        "model",
        "year",
        "plateNumber",
        "color",
        "seats",
        "vehicleType",
      ]),
    );

    if (!vehicle) return res.status(404).send("Vehicle  not found");
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "Vehicle created!" } });
  },
  list: async (req, res) => {
    const vehicles = await Vehicles.findAll({
      attributes: {
        exclude: ["createdAt", "updatedAt"],
      },
    });
    if (!vehicles) return res.status(404).send("Vehicle  not found");
    res.status(200).json({ data: vehicles });
  },
  listById: async (req, res) => {
    const vehicle = await Vehicles.findByPk(req.params.vehicleId);
    if (!vehicle) return res.status(404).send("Vehicle  not found");
    res.status(200).json({ data: vehicle });
  },
  update: async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    let vehicle = await Vehicles.findByPk(req.params.vehicleId);
    if (!vehicle) return res.status(404).send("Vehicle  not found");
    await vehicle.update(
      _.pick(req.body, [
        "driverId",
        "make",
        "model",
        "year",
        "plateNumber",
        "color",
        "seats",
        "vehicleType",
      ]),
    );
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "Vehicle updated!" } });
  },
  delete: async (req, res) => {
    let vehicle = await Vehicles.findByPk(req.params.vehicleId);
    if (!vehicle) return res.status(404).send("Vehicle  not found");
    await vehicle.destroy();
    res.status(204).send("Vehicle deleted");
  },
};

// Errors thrown by any handler go to middleware/errorHandler.js.
module.exports = vehiclesController;
