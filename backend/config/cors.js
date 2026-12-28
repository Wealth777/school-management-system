const cors = require("cors");
const env = require("./env.js");
const AppError = require("../utils/AppError.js");

function isSchoolPortalOrigin(origin) {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== env.APP_PROTOCOL + ":" || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    const suffix = "." + env.APP_BASE_DOMAIN;
    const slug = host.endsWith(suffix) ? host.slice(0, -suffix.length) : "";
    return Boolean(slug && !slug.includes(".") && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug));
  } catch {
    return false;
  }
}

module.exports = cors({
  origin(origin, cb) {
    if (!origin || env.CORS_ORIGINS.includes(origin) || isSchoolPortalOrigin(origin)) return cb(null, true);
    return cb(new AppError("Origin is not allowed by CORS policy", 403));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400,
});
