function clockTime(date = new Date()) {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: process.env.TIME_ZONE || "America/Toronto",
  });
}

module.exports = { clockTime };
