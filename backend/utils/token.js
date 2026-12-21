const jwt = require("jsonwebtoken");
const env = require("../config/env.js");


const signAccessToken = (payload) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });


const signRefreshToken = (payload) =>
  jwt.sign({ ...payload, tokenType: "refresh" }, env.JWT_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });


const verifyToken = (token, options = {}) =>
  jwt.verify(token, env.JWT_SECRET, options);


module.exports = { signAccessToken, signRefreshToken, verifyToken };
