const _ = require("lodash");
const Tariffs = require("../models").Tariffs;
const { validate } = require("../models/tariffs");

const tariffsController = {
  create: async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    const tariff = await Tariffs.create(
      _.pick(req.body, [
        "name",
        "tariff_starttime",
        "tariff_endtime",
        "per_km_rate",
        "currency",
      ]),
    );

    if (!tariff) return res.status(404).send("Tariff  not found");
    res.status(200).json(tariff);
  },
  list: async (req, res) => {
    const tariffs = await Tariffs.findAll();
    if (!tariffs) return res.status(404).send("Tariff  not found");
    res.status(200).json(tariffs);
  },
  listById: async (req, res) => {
    const tariff = await Tariffs.findByPk(req.params.tariffId);
    if (!tariff) return res.status(404).send("tariff  not found");
    res.status(200).json(tariff);
  },

  update: async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    let tariff = await Tariffs.findByPk(req.params.tariffId);
    if (!tariff) return res.status(404).send("Tariff  not found");
    await tariff.update(
      _.pick(req.body, [
        "name",
        "tariff_starttime",
        "tariff_endtime",
        "per_km_rate",
        "currency",
      ]),
    );
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "Tariff updated!" } });
  },

  delete: async (req, res) => {
    let tariff = await Tariffs.findByPk(req.params.tariffId);
    if (!tariff) return res.status(404).send("Tariff  not found");
    await tariff.destroy();
    res.status(200).json("Tariff deleted");
  },
};

module.exports = tariffsController;
