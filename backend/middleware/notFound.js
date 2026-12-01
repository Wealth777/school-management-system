const HTTP_STATUS = require("../constants/httpStatus.js");
const { sendError } = require("../utils/responseStruture.js")

const notFound = (req, res) => {
  sendError(res, false, HTTP_STATUS.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`);
};

module.exports = notFound;