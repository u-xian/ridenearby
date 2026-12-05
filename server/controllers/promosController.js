const promoService = require("../services/promoService");
const {
  validate,
  validatePromoUpdate,
  validateApply,
} = require("../models/promocodes");
const AppError = require("../utils/AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const promosController = {
  create: async (req, res) => {
    const { error, value } = validate(req.body);
    check(error);
    res.status(201).json(await promoService.create(req.user, value));
  },

  list: async (req, res) => {
    res.status(200).json(await promoService.list(req.query));
  },

  listById: async (req, res) => {
    res.status(200).json(await promoService.get(req.params.promoId));
  },

  update: async (req, res) => {
    const { error, value } = validatePromoUpdate(req.body);
    check(error);
    res.status(200).json(await promoService.update(req.params.promoId, value));
  },

  preview: async (req, res) => {
    res.status(200).json(await promoService.preview(req.user, req.query));
  },

  apply: async (req, res) => {
    const { error, value } = validateApply(req.body);
    check(error);
    res
      .status(201)
      .json(await promoService.apply(req.user, req.params.tripId, value));
  },
};

module.exports = promosController;
