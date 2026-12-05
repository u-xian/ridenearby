const _ = require("lodash");
const { Op } = require("sequelize");
const Trips = require("../models").Trips;
const Tariffs = require("../models").Tariffs;
const { validate } = require("../models/trips");
const stripePayment = require("../payment/stripeProvider");

const tripsController = {
  create: async (req, res) => {
    const { error } = validate(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    const startTime = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "America/Toronto",
    });

    const trip = await Trips.create({
      ..._.pick(req.body, ["driverId", "riderId"]),
      trip_status: "active",
      trip_starttime: startTime,
      complete_distance: 0,
    });

    if (!trip) return res.status(404).send("trip  not found");
    res.status(200).json(trip);
  },
  list: async (req, res) => {
    const trips = await Trips.findAll();
    if (!trips) return res.status(404).send("trips  not found");
    res.status(200).json(trips);
  },
  listById: async (req, res) => {
    const trip = await Trips.findByPk(req.params.tripId);
    if (!trip) return res.status(404).send("trip  not found");
    res.status(200).json(trip);
  },

  listActiveTrips: async (req, res) => {
    const trips = await Trips.findAll({
      where: { trip_status: "active" },
    });
    if (!trips) return res.status(404).send("trips  not found");
    res.status(200).json(trips);
  },

  completeTrip: async (req, res) => {
    const endTime = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "America/Toronto",
    });

    const data = _.pick(req.body, ["complete_distance", "paymentMethod"]);
    let trip = await Trips.findByPk(req.params.tripId);
    if (!trip) return res.status(404).send("Trip  not found");

    const tariff = await Tariffs.findOne({
      where: {
        is_active: true,
        tariff_starttime: { [Op.lte]: trip.trip_starttime },
        tariff_endtime: { [Op.gt]: endTime },
      },
    });

    //Calculate the amount to pay with the Tariff
    const totalAmount = tariff.per_km_rate * Number(data.complete_distance);

    //Complete the trip
    await trip.update({
      ...data,
      trip_status: "completed",
      total_amount: totalAmount,
      trip_endtime: endTime,
    });
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "Trip Completed" } });

    // Initiate the payment with stripe
    const payment = await stripePayment.createPayment(
      trip.id,
      totalAmount,
      data.paymentMethod,
    );
    await trip.update({
      paymentReference: payment.reference,
      paymentStatus: payment.status,
      paidAt: payment.status === "paid" ? new Date() : null,
    });
    res.status(200).json({
      data: {
        reference: payment.reference,
        status: payment.status,
        clientSecret: payment.clientSecret,
      },
    });
  },

  updateTripStatus: async (req, res) => {
    const trip = await Trips.findByPk(req.params.tripId);
    if (!trip) return res.status(404).send("trip  not found");
    if (!trip.paymentReference)
      return res.status(200).json({ data: { status: "unpaid" } });
    const { status } = await stripePayment.getStatus(trip.paymentReference);
    if (status !== trip.paymentStatus)
      await trip.update({
        paymentStatus: status,
        paidAt: status === "paid" ? new Date() : trip.paidAt,
      });
    res.status(200).json({ data: { status } });
  },

  delete: async (req, res) => {
    let trip = await Trips.findByPk(req.params.tripId);
    if (!trip) return res.status(404).send("trip  not found");
    trip.destroy();
    res.status(200).json("trip deleted");
  },
};

module.exports = tripsController;
