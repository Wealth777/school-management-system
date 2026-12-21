const rateLimit = require("express-rate-limit");

const make = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message,
      errors: null,
      timestamp: new Date().toISOString(),
    },
  });


module.exports = {
  apiLimiter: make(200, "Too many requests. Please try again later."),
  authLimiter: make(
    10,
    "Too many authentication attempts. Please try again later.",
  ),
};
