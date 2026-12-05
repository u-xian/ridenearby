const { Op } = require("sequelize");
const AppError = require("../utils/AppError");

function getPage(query, defaultSize = 50, maxSize = 200) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(
    maxSize,
    Math.max(1, parseInt(query.pageSize, 10) || defaultSize),
  );
  return { page, pageSize, limit: pageSize, offset: (page - 1) * pageSize };
}

function getDateRange(query) {
  const range = {};
  if (query.from) {
    const from = new Date(query.from + "T00:00:00");
    if (Number.isNaN(from.getTime()))
      throw new AppError(400, "from must be a date like 2026-12-31");
    range[Op.gte] = from;
  }
  if (query.to) {
    const to = new Date(query.to + "T00:00:00");
    if (Number.isNaN(to.getTime()))
      throw new AppError(400, "to must be a date like 2026-12-31");
    range[Op.lt] = new Date(to.getTime() + 86400000);
  }
  return range;
}

function toId(value, name = "id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1)
    throw new AppError(400, `${name} must be a number`);
  return id;
}

function envNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

module.exports = { getPage, getDateRange, toId, envNumber };
