const morgan = require("morgan");
const logger = require("../logger.js");

morgan.token("safe-url", (req) => req.path);

module.exports = morgan(":method :safe-url :status :response-time ms", {
  stream: { write: (msg) => logger.http(msg.trim()) },
});
