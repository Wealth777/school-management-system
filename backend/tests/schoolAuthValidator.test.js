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

test("school administrator login uses email and password without a client tenant selector", () => {
  assert.ok(loginSchema.validate({ email: "bad", password: "x" }).error);
  const result = loginSchema.validate({ email: "admin@example.com", password: "password" });
  assert.equal(result.error, undefined);
  assert.equal(Object.hasOwn(result.value, "schoolId"), false);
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
  assert.equal(Object.hasOwn(result.value, "schoolId"), false);
});

test("proprietor login uses the resolved tenant and normalized email", () => {
  const result = proprietorLoginSchema.validate({
    email: "OWNER@example.com",
    password: "a-secure-password-123",
  });
  assert.equal(result.error, undefined);
  assert.equal(result.value.email, "owner@example.com");
});
