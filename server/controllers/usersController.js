require("dotenv").config();
const bcrypt = require("bcrypt");
const _ = require("lodash");
const Users = require("../models").Users;
const { validateUserCreation } = require("../models/users");

const usersController = {
  create: async (req, res) => {
    const { error, value } = validateUserCreation(req.body);
    if (error) return res.status(400).json({ data: error.details[0].message });

    const userExist = await Users.findOne({ where: { email: req.body.email } });
    if (userExist)
      return res.status(200).json({
        data: { status: 0, statusMessage: "User already registered." },
      });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(process.env.defaultPassword, salt);

    const user = await Users.create({
      email: value.email,
      profileid: value.profileid,
      password: passwordHash,
    });

    if (!user) return res.status(404).json({ data: "user  not found" });
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "User created!" } });
  },
  list: async (req, res) => {
    const users = await Users.findAll();
    if (!users) return res.status(404).send("users  not found");
    res.status(200).json({ data: users });
  },
  listById: async (req, res) => {
    const user = await Users.findByPk(req.params.userId);
    if (!user) return res.status(404).send("users  not found");
    res.status(200).json({ data: user });
  },
  update: async (req, res) => {
    const { error } = validateUserCreation(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    let user = await Users.findByPk(req.params.userId);
    if (!user) return res.status(404).send("user  not found");
    await user.update(_.pick(req.body, ["email", "profileid"]));
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "User updated!" } });
  },
  delete: async (req, res) => {
    let user = await Users.findByPk(req.params.userId);
    if (!user) return res.status(404).send("user  not found");
    await user.destroy();
    res.status(204).send("user deleted");
  },
};

// Errors thrown by any handler go to middleware/errorHandler.js.
module.exports = usersController;
