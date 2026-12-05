const Joi = require("joi");

const point = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
});

// POST /rides. The rider is the logged-in rider. An admin must send riderId.
function validateRequest(body) {
  const schema = Joi.object({
    riderId: Joi.number().integer().min(1),
    pickup: point.required(),
    dropoff: point.required(),
  });
  return schema.validate(body || {});
}

// POST /rides/:tripId/finish. Without distanceKm the straight line is used.
function validateFinish(body) {
  const schema = Joi.object({
    distanceKm: Joi.number().positive().max(1000),
  });
  return schema.validate(body || {});
}

// POST /rides/:tripId/cancel
function validateCancel(body) {
  const schema = Joi.object({
    reason: Joi.string().min(2).max(255).allow("", null),
  });
  return schema.validate(body || {});
}

module.exports = { validateRequest, validateFinish, validateCancel };
