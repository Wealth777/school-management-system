const test = require("node:test");
const assert = require("node:assert/strict");
const {
  setupSchema,
  loginSchema,
  proprietorPasswordSchema,
  proprietorLoginSchema,
} = require("../validators/school/schoolAuth.validator.js");

test("school setup requires a long password and one-time token", () => {
  assert.ok(setupSchema.validate({ setupToken: "short", password: "weak" }).error);
  assert.equal(setupSchema.validate({ setupToken: "a".repeat(40), password: "a-secure-password-123" }).error, undefined);
});

test("school administrator login requires school ID, valid email, and password", () => {
  assert.ok(loginSchema.validate({ email: "bad", password: "x" }).error);
  assert.equal(loginSchema.validate({ schoolId: "SCH-123", email: "admin@example.com", password: "password" }).error, undefined);
});

test("proprietor password setup requires a verified-account email and strong password", () => {
  assert.ok(proprietorPasswordSchema.validate({
    email: "owner@example.com",
    password: "short",
  }).error);
  const result = proprietorPasswordSchema.validate({
    email: "OWNER@example.com",
    password: "a-secure-password-123",
  });
  assert.equal(result.error, undefined);
  assert.equal(result.value.email, "owner@example.com");
});

test("proprietor login requires a school selection and normalized email", () => {
  assert.ok(proprietorLoginSchema.validate({
    email: "owner@example.com",
    password: "a-secure-password-123",
  }).error);
  const result = proprietorLoginSchema.validate({
    schoolId: "SCH-123",
    email: "OWNER@example.com",
    password: "a-secure-password-123",
  });
  assert.equal(result.error, undefined);
  assert.equal(result.value.email, "owner@example.com");
});
