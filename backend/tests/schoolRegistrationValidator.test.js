const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateRegistration,
  verificationSchema,
  resendVerificationSchema,
} = require("../validators/school/schoolRegistration.validator.js");

test("school registration accepts an omitted school email and registration number", () => {
  const result = validateRegistration({
    name: "Sample Academy",
    abbreviation: "SAMPLE",
    phoneNumber: "+2348012345678",
    proprietorFullName: "Ada Example",
    proprietorEmail: "ADA@example.com",
  });

  assert.equal(result.error, undefined);
  assert.equal(result.value.email, null);
  assert.equal(result.value.configuration.registrationNumber, null);
  assert.equal(result.value.proprietor.email, "ada@example.com");
});

test("school registration rejects an invalid proprietor email", () => {
  const result = validateRegistration({
    name: "Sample Academy",
    abbreviation: "SAMPLE",
    phoneNumber: "+2348012345678",
    proprietorFullName: "Ada Example",
    proprietorEmail: "invalid-email",
  });

  assert.ok(result.error);
  assert.ok(result.error.details.some((item) => item.path[0] === "proprietorEmail"));
});

test("verification schema accepts only six-digit codes", () => {
  assert.equal(
    verificationSchema.validate({ email: "owner@example.com", otp: "123456" }).error,
    undefined,
  );
  assert.ok(
    verificationSchema.validate({ email: "owner@example.com", otp: "12345" }).error,
  );
});

test("resend schema normalizes proprietor email", () => {
  const result = resendVerificationSchema.validate({ email: "OWNER@example.com" });
  assert.equal(result.error, undefined);
  assert.equal(result.value.email, "owner@example.com");
});

test("school registration rejects unsupported academic categories", () => {
  const result = validateRegistration({
    name: "Sample Academy",
    abbreviation: "SAMPLE",
    phoneNumber: "+2348012345678",
    proprietorFullName: "Ada Example",
    proprietorEmail: "ada@example.com",
    configuration: { categories: ["college"] },
  });
  assert.ok(result.error);
  assert.ok(result.error.details.some((item) => item.path[0] === "configuration.categories"));
});

test("school registration validates optional website and alternative phone", () => {
  const result = validateRegistration({
    name: "Sample Academy",
    abbreviation: "SAMPLE",
    phoneNumber: "+2348012345678",
    alternativePhoneNumber: "invalid",
    website: "javascript:alert(1)",
    proprietorFullName: "Ada Example",
    proprietorEmail: "ada@example.com",
  });
  assert.ok(result.error);
  assert.ok(result.error.details.some((item) => item.path[0] === "website"));
  assert.ok(result.error.details.some((item) => item.path[0] === "alternativePhoneNumber"));
});
