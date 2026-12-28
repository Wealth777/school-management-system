const dotenv = require("dotenv");
dotenv.config();

const allowed = ["development", "test", "production"];
const NODE_ENV = process.env.NODE_ENV || "development";
if (!allowed.includes(NODE_ENV)) throw new Error("NODE_ENV must be development, test, or production");

const prod = NODE_ENV === "production";
const int = (key, value, fallback, min, max) => {
  const n = value === undefined || value === "" ? fallback : Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(key + " must be an integer between " + min + " and " + max);
  return n;
};
const requireValue = (key, value, fallback) => {
  const v = value || fallback;
  if (!v) throw new Error("Missing required environment variable: " + key);
  return v;
};

const APP_BASE_DOMAIN = requireValue("APP_BASE_DOMAIN", process.env.APP_BASE_DOMAIN, "localhost").toLowerCase().trim();
if (APP_BASE_DOMAIN.length > 253 || !/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(APP_BASE_DOMAIN)) {
  throw new Error("APP_BASE_DOMAIN must be a valid hostname without protocol, path, or port");
}
const APP_PROTOCOL = (process.env.APP_PROTOCOL || (prod ? "https" : "http")).toLowerCase();
if (!["http", "https"].includes(APP_PROTOCOL)) throw new Error("APP_PROTOCOL must be http or https");

const env = {
  NODE_ENV,
  IS_PRODUCTION: prod,
  APP_NAME: process.env.APP_NAME || "School Management System",
  APP_BASE_DOMAIN,
  APP_PROTOCOL,
  PORT: int("PORT", process.env.PORT, 5000, 1, 65535),
  API_PREFIX: process.env.API_PREFIX || "/api/v1",
  CLIENT_URL: requireValue("CLIENT_URL", process.env.CLIENT_URL, prod ? undefined : "http://localhost:5173"),
  LOG_LEVEL: process.env.LOG_LEVEL || (prod ? "info" : "debug"),
  DATABASE_URL: requireValue("DATABASE_URL", process.env.DATABASE_URL, prod ? undefined : "mongodb://127.0.0.1:27017/school_management_system"),
  JWT_SECRET: requireValue("JWT_SECRET", process.env.JWT_SECRET, prod ? undefined : "development-only-change-this-secret-32chars"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "15m",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  BCRYPT_SALT_ROUNDS: int("BCRYPT_SALT_ROUNDS", process.env.BCRYPT_SALT_ROUNDS, 12, 10, 15),
  BODY_LIMIT: process.env.BODY_LIMIT || "1mb",
  TRUST_PROXY: process.env.TRUST_PROXY || (prod ? "1" : "false"),
  COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE || (prod ? "none" : "lax"),
  COOKIE_SECURE: process.env.COOKIE_SECURE === undefined ? prod : process.env.COOKIE_SECURE === "true",
  API_SERVER_URL: process.env.API_SERVER_URL || null,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || null,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || null,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || null,
  SMTP_HOST: process.env.SMTP_HOST || null,
  SMTP_PORT: int("SMTP_PORT", process.env.SMTP_PORT, 587, 1, 65535),
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER || null,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || null,
  EMAIL_FROM: process.env.EMAIL_FROM || null,
};

env.CORS_ORIGINS = (process.env.CORS_ORIGINS || env.CLIENT_URL).split(",").map((x) => x.trim()).filter(Boolean);
if (env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters");
if (!["debug", "info", "warn", "error"].includes(env.LOG_LEVEL)) throw new Error("LOG_LEVEL must be debug, info, warn, or error");
if (!env.API_PREFIX.startsWith("/") || env.API_PREFIX.endsWith("/")) throw new Error("API_PREFIX must start with / and must not end with /");
if (!["lax", "strict", "none"].includes(env.COOKIE_SAME_SITE) || (env.COOKIE_SAME_SITE === "none" && !env.COOKIE_SECURE)) throw new Error("Invalid cookie security configuration");

module.exports = Object.freeze(env);
