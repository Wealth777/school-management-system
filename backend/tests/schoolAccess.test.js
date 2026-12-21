const test = require("node:test");
const assert = require("node:assert/strict");
const { isSchoolAccessAllowed } = require("../middleware/schoolAccess.js");

test("pending active schools retain access", () => {
  assert.equal(isSchoolAccessAllowed({ registrationStatus: "pending", status: "active" }), true);
});

test("approved active schools retain access", () => {
  assert.equal(isSchoolAccessAllowed({ registrationStatus: "approved", status: "active" }), true);
});

test("rejected schools are denied even when operational status is active", () => {
  assert.equal(isSchoolAccessAllowed({ registrationStatus: "rejected", status: "active" }), false);
});

test("suspended and deactivated schools are denied", () => {
  for (const status of ["suspended", "deactivated"]) {
    assert.equal(isSchoolAccessAllowed({ registrationStatus: "approved", status }), false);
  }
});
