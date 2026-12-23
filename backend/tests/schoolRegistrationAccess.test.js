const test = require("node:test");
const assert = require("node:assert/strict");
const { isSchoolAccessAllowed } = require("../middleware/schoolAccess.js");

test("unverified self-registered school with pending review is blocked", () => {
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "self_registration",
      registrationStatus: "pending",
      status: "active",
      proprietorId: { emailVerifiedAt: null },
    }),
    false,
  );
});

test("verified self-registered school with pending review is allowed", () => {
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "self_registration",
      registrationStatus: "pending",
      status: "active",
      proprietorId: { emailVerifiedAt: new Date() },
    }),
    true,
  );
});

test("verified self-registered approved school is allowed when active", () => {
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "self_registration",
      registrationStatus: "approved",
      status: "active",
      proprietorId: { emailVerifiedAt: new Date() },
    }),
    true,
  );
});

test("suspended and rejected schools are blocked", () => {
  const verifiedProprietor = { emailVerifiedAt: new Date() };
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "self_registration",
      registrationStatus: "approved",
      status: "suspended",
      proprietorId: verifiedProprietor,
    }),
    false,
  );
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "self_registration",
      registrationStatus: "rejected",
      status: "active",
      proprietorId: verifiedProprietor,
    }),
    false,
  );
});

test("existing admin-created schools retain their existing access rule", () => {
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "admin_created",
      registrationStatus: "pending",
      status: "active",
      proprietorId: null,
    }),
    true,
  );
});

test("self-registered school without a linked proprietor is blocked", () => {
  assert.equal(
    isSchoolAccessAllowed({
      registrationSource: "self_registration",
      registrationStatus: "pending",
      status: "active",
      proprietorId: null,
    }),
    false,
  );
});
