const test = require("node:test");
const assert = require("node:assert/strict");
const { createSchoolSchema, reasonSchema, reconsiderSchema } = require("../validators/admin/adminSchool.validator.js");

test("school creation requires school identity and initial administrator details", () => {
  const missing = createSchoolSchema.validate({ name: "School", abbreviation: "SCH", email: "school@example.com", phoneNumber: "08012345678" });
  assert.ok(missing.error);
  const valid = createSchoolSchema.validate({
    name: "School", abbreviation: "SCH", email: "school@example.com", phoneNumber: "08012345678",
    administrator: { fullName: "Admin User", email: "admin@example.com" },
    configuration: { categories: ["primary"] },
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.value.email, "school@example.com");
});

test("school rejection requires a reason", () => {
  assert.ok(reasonSchema.validate({}).error);
  assert.equal(reasonSchema.validate({ reason: "Incomplete documents" }).error, undefined);
});

test("reconsideration only accepts pending or approved", () => {
  assert.ok(reconsiderSchema.validate({ registrationStatus: "rejected" }).error);
  assert.equal(reconsiderSchema.validate({ registrationStatus: "approved" }).error, undefined);
});

test("platform owner can create a school without a school contact email", () => {
  const result = createSchoolSchema.validate({
    name: "No Email Academy",
    abbreviation: "NEA",
    phoneNumber: "08012345678",
    proprietor: { fullName: "Owner User", email: "owner@example.com" },
  });
  assert.equal(result.error, undefined);
  assert.equal(result.value.email, null);
});
