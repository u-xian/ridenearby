const cardProvider = require("./cardProvider");
const momoProvider = require("./momoProvider");
const fakeProvider = require("./fakeProvider");
const cashProvider = require("./cashProvider");

const providers = {
  stripe: cardProvider,
  momo: momoProvider,
  fake: fakeProvider,
  cash: cashProvider,
};

function providerNameFor(method) {
  if (method === "cash") return "cash";
  if (method === "card")
    return process.env.PAYMENT_PROVIDER === "stripe" ? "stripe" : "fake";
  if (method === "momo")
    return process.env.MOMO_PROVIDER === "momo" ? "momo" : "fake";
  throw new Error(`Unknown payment method: ${method}`);
}

function byName(name) {
  const provider = providers[name];
  if (!provider) throw new Error(`Unknown payment provider: ${name}`);
  return provider;
}

module.exports = { providerNameFor, byName };
