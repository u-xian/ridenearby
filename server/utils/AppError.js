class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true; // lets errorHandler send this message to the client
  }
}

module.exports = AppError;
