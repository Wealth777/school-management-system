const authenticate = require("./authenticate.js");
const schoolAccess = require("./schoolAccess.js");

module.exports = (req, res, next) =>
  authenticate(req, res, (error) => error ? next(error) : schoolAccess(req, res, next));
