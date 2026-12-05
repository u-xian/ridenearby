// Money is kept with 2 decimals. These two keep the sums exact.
const money = (value) => Math.round(Number(value || 0) * 100) / 100;
const cents = (value) => Math.round(Number(value || 0) * 100);

module.exports = { money, cents };
