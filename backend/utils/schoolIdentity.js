const env = require("../config/env.js");
const AppError = require("./AppError.js");

const RESERVED_SCHOOL_SLUGS = new Set([
  "www", "api", "admin", "app", "mail", "support", "docs", "status",
  "static", "assets", "cdn", "dashboard", "help", "billing", "auth",
]);

function normalizeSchoolSlug(value) {
  if (typeof value !== "string") {
    throw new AppError("A school abbreviation is required to create a portal address", 422);
  }

  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug || slug.length > 50 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug)) {
    throw new AppError("The school abbreviation does not produce a valid portal address", 422);
  }
  if (RESERVED_SCHOOL_SLUGS.has(slug)) {
    throw new AppError("This portal address is reserved by the platform", 409);
  }
  return slug;
}

function validateSchoolSlug(value) {
  if (typeof value !== "string") {
    throw new AppError("A valid school slug is required", 422);
  }
  const slug = value.trim().toLowerCase();
  if (
    slug.length < 2 ||
    slug.length > 50 ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug)
  ) {
    throw new AppError("School slug must contain 2 to 50 lowercase letters, numbers, or hyphens", 422);
  }
  if (RESERVED_SCHOOL_SLUGS.has(slug)) {
    throw new AppError("This portal address is reserved by the platform", 409);
  }
  return slug;
}

function buildPortalUrl(slug) {
  return env.APP_PROTOCOL + "://" + validateSchoolSlug(slug) + "." + env.APP_BASE_DOMAIN;
}

module.exports = {
  RESERVED_SCHOOL_SLUGS,
  normalizeSchoolSlug,
  validateSchoolSlug,
  buildPortalUrl,
};
