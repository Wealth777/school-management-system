const logger = require("../logger.js");
const env = require("../config/env.js");

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  logger.error({
    message: err.message,
    method: req.method,
    url: req.originalUrl,
    statusCode,
    stack: err.stack,
  });

  const response = {
    success: false,
    message:
      statusCode >= 500 && env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Something went wrong",
  };

  if (err.details) {
    response.details = err.details;
  }

  if (env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;