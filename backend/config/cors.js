const cors = require("cors");
const env = require("./env.js");
const AppError = require("../utils/AppError.js");


module.exports = cors({
  origin(origin, cb) {
    if (!origin || env.CORS_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new AppError("Origin is not allowed by CORS policy", 403));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400,
});
