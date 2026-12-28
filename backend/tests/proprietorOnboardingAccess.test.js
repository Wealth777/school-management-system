const test = require("node:test");
const assert = require("node:assert/strict");
const { isSchoolAccessAllowed } = require("../middleware/schoolAccess.js");
test("admin-created schools remain inaccessible before proprietor onboarding", () => {
  for (const status of ["pending", "awaiting_verification", "blocked"]) {
    assert.equal(isSchoolAccessAllowed({ registrationStatus: "approved", status: "active", registrationSource: "admin_created", proprietorOnboarding: { status } }), false);
  }
});
test("admin-created schools become accessible after proprietor onboarding", () => {
  assert.equal(isSchoolAccessAllowed({ registrationStatus: "approved", status: "active", registrationSource: "admin_created", proprietorOnboarding: { status: "completed" } }), true);
});
test("self-registration access rules remain independent", () => {
  assert.equal(isSchoolAccessAllowed({ registrationStatus: "approved", status: "active", registrationSource: "self_registration", proprietorId: { emailVerifiedAt: new Date() } }), true);
  assert.equal(isSchoolAccessAllowed({ registrationStatus: "approved", status: "active", registrationSource: "self_registration", proprietorId: null }), false);
});
