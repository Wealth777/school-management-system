const test = require("node:test");
const assert = require("node:assert/strict");
const { submitSchema, verifySchema, resendSchema } = require("../validators/school/proprietorOnboarding.validator.js");
test("validates invitation and proprietor details", () => {
  assert.equal(submitSchema.validate({ token: "x".repeat(40), fullName: "Ada", email: "ADA@example.com" }).error, undefined);
  assert.ok(submitSchema.validate({ token: "bad", fullName: "", email: "bad" }).error);
});
test("requires a six digit OTP", () => {
  assert.equal(verifySchema.validate({ email: "a@example.com", otp: "123456" }).error, undefined);
  assert.ok(verifySchema.validate({ email: "a@example.com", otp: "12345" }).error);
});
test("normalizes resend email", () => {
  assert.equal(resendSchema.validate({ email: " ADA@EXAMPLE.COM " }).value.email, "ada@example.com");
});
