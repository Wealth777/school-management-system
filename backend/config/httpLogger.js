
const morgan = require("morgan");
const logger = require("../logger.js");

const stream = {
  write: (message) => logger.http(message.trim()),
};

const httpLogger = morgan(
  ":method :url :status :response-time ms - :res[content-length]",
  { stream }
);

module.exports = httpLogger;