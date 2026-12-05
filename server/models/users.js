"use strict";
const Joi = require("joi");
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Users extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Users.init(
    {
      email: DataTypes.STRING,
      password: DataTypes.STRING,
      is_active: DataTypes.BOOLEAN,
      profileid: DataTypes.INTEGER,
      first_login_flag: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: "Users",
      // Never return the password hash unless asked for explicitly with
      // Users.scope("withPassword") (login and password change only).
      defaultScope: {
        attributes: { exclude: ["password"] },
      },
      scopes: {
        withPassword: {
          attributes: { include: ["password"] },
        },
      },
    },
  );
  return Users;
};

const email = Joi.string()
  .trim()
  .lowercase()
  .email({ minDomainSegments: 2, tlds: { allow: false } });
const profileid = Joi.number().integer().positive();

const passwordRule = Joi.string()
  .min(8)
  .max(72)
  .pattern(/[a-z]/, "lowercase")
  .pattern(/[A-Z]/, "uppercase")
  .pattern(/[0-9]/, "number")
  .pattern(/^\S+$/, "no spaces")
  .messages({
    "string.min": "Password must have at least 8 characters",
    "string.max": "Password must have at most 72 characters",
    "string.pattern.name": "Password must contain {#name}",
  });

const options = { abortEarly: true, stripUnknown: true };

function validateUserCreation(user) {
  return Joi.object({
    email: email.required(),
    profileid: profileid.required(),
  }).validate(user, options);
}

function validateUserLogon(user) {
  return Joi.object({
    email: email.required(),
    password: passwordRule.required(),
  }).validate(user, options);
}

function validateConfirmPwd(user) {
  return Joi.object({
    password: passwordRule.required(),
    confirmPassword: Joi.any()
      .valid(Joi.ref("password"))
      .required()
      .messages({ "any.only": "Passwords do not match" }),
  }).validate(user, options);
}

module.exports.validateUserCreation = validateUserCreation;
module.exports.validateUserLogon = validateUserLogon;
module.exports.validateConfirmPwd = validateConfirmPwd;
