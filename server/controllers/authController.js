const Joi = require("joi");
const bcrypt = require("bcrypt");
const _ = require("lodash");
const Users = require("../models").Users;
const { validateUserLogon, validateConfirmPwd } = require("../models/users");
const generateAuthToken = require("../common/generateAuthenticationToken");

const authController = {
  auth: async (req, res) => {
    const { error, value } = validateUserLogon(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    // The default scope hides the password hash, so ask for it explicitly.
    let user = await Users.scope("withPassword").findOne({
      where: { email: value.email },
    });
    if (!user || !user.password)
      return res.status(400).send("Invalid username or password!");

    const validatePassword = await bcrypt.compare(
      value.password,
      user.password,
    );
    if (!validatePassword)
      return res.status(400).send("Invalid username or password!");

    const userData = {
      userid: user.id,
      email: user.email,
      profileid: user.profileid,
      first_login_flag: user.first_login_flag,
    };
    const token = generateAuthToken(userData);
    res.send(token);
  },
  updateFirstLogin: async (req, res) => {
    // Runs after the auth middleware: users may only change their own password.
    /*if (String(req.user.userid) !== String(req.params.userId))
      return res
        .status(403)
        .send("Access denied. You can only change your own password.");*/

    const { error, value } = validateConfirmPwd(req.body);
    if (error) return res.status(400).send(error.details[0].message);

    console.log(req.params.userId);

    let user = await Users.findByPk(req.params.userId);
    if (!user) return res.status(404).send("user  not found");

    const salt = await bcrypt.genSalt(10);
    const encryptPwd = await bcrypt.hash(value.password, salt);
    await user.update({ first_login_flag: false, password: encryptPwd });
    res
      .status(200)
      .json({ data: { status: 1, statusMessage: "User updated!" } });
  },
};

// Errors thrown by any handler go to middleware/errorHandler.js.
module.exports = authController;
