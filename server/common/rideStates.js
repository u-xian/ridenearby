const OPEN = ["requested", "accepted", "arrived", "in_progress"];
const WITH_DRIVER = ["accepted", "arrived", "in_progress"];
const ALL = [...OPEN, "completed", "cancelled"];

module.exports = { OPEN, WITH_DRIVER, ALL };
