const test = require("node:test");
const assert = require("node:assert/strict");
const School = require("../models/School.js");
const Invitation = require("../models/ProprietorInvitation.js");
const Otp = require("../models/ProprietorOnboardingOtp.js");
test("school model defines explicit proprietor onboarding states", () => {
  const path = School.schema.path("proprietorOnboarding.status");
  assert.ok(path);
  assert.deepEqual(path.enumValues, ["not_required", "pending", "awaiting_verification", "completed", "blocked"]);
});
test("invitation and OTP secrets are excluded from default model selection", () => {
  assert.equal(Invitation.schema.path("tokenHash").options.select, false);
  assert.equal(Otp.schema.path("codeHash").options.select, false);
});
