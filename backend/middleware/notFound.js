const { sendError } = require("../utils/responseStruture.js");

module.exports = (req, res) =>
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
