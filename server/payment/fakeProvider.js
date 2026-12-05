const fakeProvider = {
  async createPayment({ paymentId, method, paymentMethod, phone }) {
    if (method === "card") {
      if (paymentMethod === "pm_card_declined")
        throw new Error("Your card was declined");
      return { reference: `fake_card_${paymentId}`, status: "paid" };
    }
    // the last digit of the phone is kept in the reference, so a restart changes nothing
    return {
      reference: `fake_momo_${paymentId}_${String(phone).slice(-1)}`,
      status: "pending",
    };
  },

  async getStatus(reference) {
    if (reference.startsWith("fake_momo_")) {
      if (reference.endsWith("_0"))
        return { status: "failed", reason: "The payer rejected the payment" };
      return { status: "paid" };
    }
    return { status: "paid" };
  },

  async refund({ paymentId, refundId }) {
    return {
      reference: `fake_refund_${paymentId}_${refundId}`,
      status: "done",
    };
  },
};

module.exports = fakeProvider;
