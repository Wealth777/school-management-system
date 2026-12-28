const test = require("node:test");
const assert = require("node:assert/strict");
const env = require("../config/env.js");
const School = require("../models/School.js");
const {
  normalizeSchoolSlug,
  validateSchoolSlug,
  buildPortalUrl,
} = require("../utils/schoolIdentity.js");

test("normalizes abbreviations into lowercase hostname slugs", () => {
  assert.equal(normalizeSchoolSlug("SCICT"), "scict");
  assert.equal(normalizeSchoolSlug("Green Field"), "green-field");
  assert.equal(normalizeSchoolSlug("King's College"), "kings-college");
  assert.equal(normalizeSchoolSlug("  Bright Future  "), "bright-future");
});

test("rejects reserved, empty, and overlong school slugs", () => {
  assert.throws(() => normalizeSchoolSlug("admin"), /reserved/i);
  assert.throws(() => validateSchoolSlug("www"), /reserved/i);
  assert.throws(() => validateSchoolSlug(""), /school slug/i);
  assert.throws(() => validateSchoolSlug("a".repeat(51)), /2 to 50/i);
});

test("rejects unsupported hostname characters", () => {
  assert.throws(() => validateSchoolSlug("school_name"), /2 to 50/i);
  assert.throws(() => validateSchoolSlug("-school"), /2 to 50/i);
  assert.throws(() => validateSchoolSlug("school-"), /2 to 50/i);
});

test("builds portal URL from centralized domain configuration", () => {
  assert.equal(buildPortalUrl("scict"), env.APP_PROTOCOL + "://scict." + env.APP_BASE_DOMAIN);
});


test("school model persists portal URLs and enforces globally unique slugs", () => {
  assert.ok(School.schema.path("portalUrl"));
  assert.equal(School.schema.path("portalUrl").instance, "String");
  const slugIndex = School.schema.indexes().find(([keys, options]) =>
    keys.schoolSlug === 1 && options.unique === true,
  );
  assert.ok(slugIndex, "schoolSlug must have a unique MongoDB index");
});
