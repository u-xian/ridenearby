const { TripEvents } = require("../models");

// Every change of a trip leaves a line here, so a trip can always be explained:
// who asked, who was offered, who accepted, who cancelled and why.
const tripEventService = {
  // t: the transaction of the caller, so the event and the change go together
  record: (t, tripId, { type, from, to, userId, note }) =>
    TripEvents.create(
      {
        tripId,
        type,
        fromStatus: from || null,
        toStatus: to || null,
        actorUserId: userId || null,
        note: note || null,
      },
      { transaction: t },
    ),

  list: (tripId) =>
    TripEvents.findAll({ where: { tripId }, order: [["id", "ASC"]] }),
};

module.exports = tripEventService;
