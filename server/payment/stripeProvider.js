const Stripe = require("stripe");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const toStatus = (s) =>
  s === "succeeded"
    ? "paid"
    : s === "canceled" || s === "requires_payment_method"
      ? "failed"
      : "pending";

const stripePayment = {
  async createPayment(transactionId, amount, paymentMethod) {
    const currency = process.env.PAYMENT_CURRENCY;
    if (!currency) throw new Error("PAYMENT_CURRENCY is missing in .env");
    const intent = await stripe.paymentIntents.create(
      {
        amount: Math.round(Number(amount) * 100), // smallest unit, from the DATABASE
        currency: currency,
        payment_method: paymentMethod, // test card, works in test mode only
        confirm: true, // pay right now
        automatic_payment_methods: { enabled: true, allow_redirects: "never" },
        metadata: { transactionId: String(transactionId) },
      },
      { idempotencyKey: `Transaction-${transactionId}` }, // the same call cannot charge twice
    );
    return {
      reference: intent.id,
      clientSecret: intent.client_secret,
      status: "pending",
    };
  },

  async getStatus(reference) {
    const intent = await stripe.paymentIntents.retrieve(reference);
    return { status: toStatus(intent.status) };
  },
};

module.exports = stripePayment;
