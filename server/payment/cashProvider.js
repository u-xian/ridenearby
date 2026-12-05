const cashProvider = {
  async createPayment({ paymentId }) {
    return { reference: `cash_${paymentId}`, status: "paid" };
  },

  async getStatus() {
    return { status: "paid" };
  },

  async refund({ paymentId, refundId }) {
    return {
      reference: `cash_refund_${paymentId}_${refundId}`,
      status: "done",
    };
  },
};

module.exports = cashProvider;
