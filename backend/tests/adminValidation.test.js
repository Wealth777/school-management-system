const test = require("node:test");
const assert = require("node:assert/strict");
const { validateLogin, validateProfilePatch } = require("../utils/adminValidation.js");

test("login normalizes email and rejects unexpected properties", () => {
  const result = validateLogin({ email: " OWNER@EXAMPLE.COM ", password: "long-password", role: "platform_owner" });
  assert.equal(result.value.email, "owner@example.com");
  assert.equal(result.errors.some((error) => error.path[0] === "role"), true);
});

test("profile patch rejects protected account fields", () => {
  const result = validateProfilePatch({ role: "platform_owner", status: "active" });
  assert.equal(result.errors.length, 2);
});

test("profile patch accepts valid partial fields", () => {
  const result = validateProfilePatch({ firstName: " Ada ", phoneNumber: "+234 800 000 0000" });
  assert.deepEqual(result.errors, []);
  assert.equal(result.value.firstName, "Ada");
});

test("profile patch rejects invalid URLs and future birth dates", () => {
  const result = validateProfilePatch({ personalWebsiteUrl: "javascript:alert(1)", dateOfBirth: "2999-01-01" });
  assert.equal(result.errors.length, 2);
});
