const test = require("node:test");
const assert = require("node:assert/strict");
const { setupSchema, loginSchema } = require("../validators/school/schoolAuth.validator.js");

test("school setup requires a long password and one-time token", () => {
  assert.ok(setupSchema.validate({ setupToken: "short", password: "weak" }).error);
  assert.equal(setupSchema.validate({ setupToken: "a".repeat(40), password: "a-secure-password-123" }).error, undefined);
});

test("school administrator login requires school ID, valid email, and password", () => {
  assert.ok(loginSchema.validate({ email: "bad", password: "x" }).error);
  assert.equal(loginSchema.validate({ schoolId: "SCH-123", email: "admin@example.com", password: "password" }).error, undefined);
});
