require("dotenv").config();
const crypto = require("crypto");

const TIMEOUT_MS = 15000;
const tokens = {}; // one token per product, kept until it is about to end

function setting(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing in .env`);
  return value;
}

const baseUrl = () => process.env.MOMO_BASE_URL;

// The keys of a product: "collection" or "disbursement"
function keysOf(product) {
  if (product === "collection")
    return {
      subscriptionKey: setting("MOMO_SUBSCRIPTION_KEY"),
      user: setting("MOMO_API_USER"),
      key: setting("MOMO_API_KEY"),
    };
  return {
    subscriptionKey: setting("MOMO_DISBURSEMENT_SUBSCRIPTION_KEY"),
    user: setting("MOMO_DISBURSEMENT_API_USER"),
    key: setting("MOMO_DISBURSEMENT_API_KEY"),
  };
}

async function call(method, url, headers, body) {
  const response = await fetch(url, {
    method,
    headers: { ...headers, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (error) {
    data = null;
  }
  if (!response.ok) {
    const detail = data?.message || data?.code || text.slice(0, 100);
    throw new Error(
      `MoMo answered ${response.status}${detail ? ": " + detail : ""}`,
    );
  }
  return data;
}

async function tokenOf(product) {
  const saved = tokens[product];
  if (saved && saved.expiresAt > Date.now() + 30000) return saved.value;

  const { subscriptionKey, user, key } = keysOf(product);
  const basic = Buffer.from(`${user}:${key}`).toString("base64");
  const data = await call("POST", `${baseUrl()}/${product}/token/`, {
    Authorization: `Basic ${basic}`,
    "Ocp-Apim-Subscription-Key": subscriptionKey,
  });
  tokens[product] = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

async function headers(product, referenceId) {
  const h = {
    Authorization: `Bearer ${await tokenOf(product)}`,
    "X-Target-Environment": process.env.MOMO_TARGET_ENVIRONMENT || "sandbox",
    "Ocp-Apim-Subscription-Key": keysOf(product).subscriptionKey,
  };
  if (referenceId) h["X-Reference-Id"] = referenceId;
  return h;
}

const currency = () =>
  process.env.MOMO_CURRENCY || process.env.PAYMENT_CURRENCY;

function toStatus(momoStatus) {
  if (momoStatus === "SUCCESSFUL") return "paid";
  if (momoStatus === "FAILED") return "failed";
  return "pending";
}

const momoProvider = {
  async createPayment({ paymentId, tripId, amount, phone }) {
    const referenceId = crypto.randomUUID();
    await call(
      "POST",
      `${baseUrl()}/collection/v1_0/requesttopay`,
      await headers("collection", referenceId),
      {
        amount: Number(amount).toFixed(2),
        currency: currency(),
        externalId: String(paymentId),
        payer: { partyIdType: "MSISDN", partyId: phone },
        payerMessage: `RideNearby trip ${tripId}`,
        payeeNote: `Payment ${paymentId}`,
      },
    );
    return { reference: referenceId, status: "pending" };
  },

  async getStatus(reference) {
    const data = await call(
      "GET",
      `${baseUrl()}/collection/v1_0/requesttopay/${reference}`,
      await headers("collection"),
    );
    const status = toStatus(data.status);
    return {
      status,
      reason: status === "failed" ? data.reason || "Payment failed" : null,
    };
  },

  async refund({ amount, phone, paymentId, refundId }) {
    const referenceId = crypto.randomUUID();
    await call(
      "POST",
      `${baseUrl()}/disbursement/v1_0/transfer`,
      await headers("disbursement", referenceId),
      {
        amount: Number(amount).toFixed(2),
        currency: currency(),
        externalId: `refund-${refundId}`,
        payee: { partyIdType: "MSISDN", partyId: phone },
        payerMessage: `RideNearby refund of payment ${paymentId}`,
        payeeNote: `Refund ${refundId}`,
      },
    );

    return { reference: referenceId, status: "pending" };
  },
};

module.exports = momoProvider;
