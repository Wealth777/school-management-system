const bcrypt = require("bcryptjs");
const env = require("../config/env.js");

async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8)
    throw new TypeError("Password must be at least 8 characters long.");
  return bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
}

async function comparePassword(password, hash) {
  if (typeof password !== "string" || typeof hash !== "string") return false;
  return bcrypt.compare(password, hash);
}

module.exports = { hashPassword, comparePassword };
