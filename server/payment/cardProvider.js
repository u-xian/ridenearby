require("dotenv").config();
const Stripe = require("stripe");

function settings() {
  const key = process.env.STRIPE_SECRET_KEY;
  const currency = process.env.PAYMENT_CURRENCY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is missing in .env");
  if (!currency) throw new Error("PAYMENT_CURRENCY is missing in .env");
  return { key, currency: currency.toLowerCase() };
}

let stripe = null;
let stripeKey = null;
function client() {
  const { key } = settings();
  if (!stripe || stripeKey !== key) {
    stripe = new Stripe(key);
    stripeKey = key;
  }
  return stripe;
}

function toStatus(stripeStatus) {
  if (stripeStatus === "succeeded") return "paid";
  if (stripeStatus === "canceled" || stripeStatus === "requires_payment_method")
    return "failed";
  return "pending";
}

const cardProvider = {
  async createPayment({ paymentId, tripId, amount, paymentMethod }) {
    const intent = await client().paymentIntents.create(
      {
        amount: Math.round(Number(amount) * 100),
        currency: settings().currency,
        payment_method: paymentMethod,
        confirm: true, // pay right now
        automatic_payment_methods: { enabled: true, allow_redirects: "never" },
        metadata: { paymentId: String(paymentId), tripId: String(tripId) },
      },
      { idempotencyKey: `ride-payment-${paymentId}` },
    );
    return {
      reference: intent.id,
      status: toStatus(intent.status),
      clientSecret: intent.client_secret,
    };
  },

  async getStatus(reference) {
    const intent = await client().paymentIntents.retrieve(reference);
    const status = toStatus(intent.status);
    return {
      status,
      reason:
        status === "failed"
          ? intent.last_payment_error?.message || "Payment failed"
          : null,
    };
  },

  async refund({ reference, amount, refundId }) {
    const refund = await client().refunds.create(
      { payment_intent: reference, amount: Math.round(Number(amount) * 100) },
      { idempotencyKey: `ride-refund-${refundId}` },
    );
    return {
      reference: refund.id,
      status: refund.status === "succeeded" ? "done" : "pending",
    };
  },
};

module.exports = cardProvider;
