const logger = require("../logger.js");
const env = require("../config/env.js");
const { sendError } = require("../utils/responseStruture.js");

function normalize(err) {
  let status = err.statusCode || err.status || 500,
    message = err.message || "An error occurred",
    errors = err.errors || err.details || null;

  if (
    err.type === "entity.parse.failed" ||
    (err instanceof SyntaxError && err.status === 400)
  ) {
    status = 400;
    message = "Malformed JSON request body";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large";
  } else if (err.code === "LIMIT_FILE_SIZE") {
    status = 413;
    message = "Uploaded file exceeds the 5MB limit";
  } else if (err.code && String(err.code).startsWith("LIMIT_")) {
    status = 422;
    message = "Invalid file upload request";
  } else if (err.name === "ValidationError") {
    status = 422;
    message = "Validation failed";
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid resource identifier";
  } else if (err.code === 11000) {
    status = 409;
    message = "A record with this value already exists";
    errors = { fields: Object.keys(err.keyValue || {}) };
  } else if (
    ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
      err.name,
    )
  ) {
    status = 401;
    message = "Invalid or expired authentication token";
  }
  if (status < 400 || status > 599) status = 500;

  return { status, message, errors };
}


module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const e = normalize(err);

  logger.error("Request failed", {
    name: err.name,
    message: err.message,
    method: req.method,
    path: req.path,
    statusCode: e.status,
    stack: env.IS_PRODUCTION ? undefined : err.stack,
  });
  
  return sendError(
    res,
    e.status,
    env.IS_PRODUCTION && e.status >= 500 ? "Internal server error" : e.message,
    env.IS_PRODUCTION && e.status >= 500 ? null : e.errors,
  );
};
