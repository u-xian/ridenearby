const { Tariffs } = require("../models");
const { clockTime } = require("../common/clock");
const AppError = require("../utils/AppError");

// The price of a kilometre depends on the time of day (see the Tariffs table).
// A tariff may cross midnight: from 22:00 to 05:00, for example.
const hhmm = (time) => String(time).slice(0, 5);

function covers(tariff, time) {
  const start = hhmm(tariff.tariff_starttime);
  const end = hhmm(tariff.tariff_endtime);
  if (start <= end) return time >= start && time <= end;
  return time >= start || time <= end; // crosses midnight
}

const rateService = {
  // The active tariff for a time (HH:MM). The newest one wins if two overlap.
  rateAt: async (time) => {
    const tariffs = await Tariffs.findAll({
      where: { is_active: true },
      order: [["id", "DESC"]],
    });
    return tariffs.find((t) => covers(t, time)) || null;
  },

  // The price of a trip of `km` kilometres, at the time the trip started
  fareFor: async (km, startedAt) => {
    const time = clockTime(startedAt);
    const tariff = await rateService.rateAt(time);
    if (!tariff) throw new AppError(409, `There is no tariff for ${time}`);
    const rate = Number(tariff.per_km_rate);
    const amount = Math.round(rate * km * 100) / 100;
    return { amount, rate, tariffId: tariff.id, tariffName: tariff.name };
  },
};

module.exports = rateService;
