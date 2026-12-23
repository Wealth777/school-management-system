const test = require("node:test");
const assert = require("node:assert/strict");

const School = require("../models/School.js");
const Proprietor = require("../models/Proprietor.js");
const EmailVerification = require("../models/EmailVerification.js");

test("school contact email is optional", () => {
  assert.notEqual(School.schema.path("email").isRequired, true);
});

test("school stores a Cloudinary public identifier", () => {
  assert.ok(School.schema.path("logoPublicId"));
});

test("school can reference a shared proprietor account", () => {
  assert.equal(School.schema.path("proprietorId").options.ref, "Proprietor");
});

test("proprietor email is the unique account identity", () => {
  const indexes = Proprietor.schema.indexes();
  assert.ok(indexes.some(([keys, options]) => keys.email === 1 && options.unique));
});

test("verification codes are stored as hashes and expire automatically", () => {
  assert.equal(EmailVerification.schema.path("codeHash").options.select, false);
  const indexes = EmailVerification.schema.indexes();
  assert.ok(indexes.some(([keys, options]) => keys.expiresAt === 1 && options.expireAfterSeconds === 0));
  assert.ok(indexes.some(([keys, options]) => keys.email === 1 && options.unique));
});
