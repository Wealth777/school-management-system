const test = require("node:test");
const assert = require("node:assert/strict");
const { hostnameFromHostHeader } = require("../middleware/resolveSchoolTenant.js");

test("normalizes a valid host header and removes the port", () => {
  assert.equal(hostnameFromHostHeader("SCICT.edossier.app:443"), "scict.edossier.app");
});

test("rejects forwarded-host style lists and malformed host headers", () => {
  assert.throws(() => hostnameFromHostHeader("scict.edossier.app, evil.example"), /Invalid request hostname/);
  assert.throws(() => hostnameFromHostHeader("scict.edossier.app/path"), /Invalid request hostname/);
  assert.throws(() => hostnameFromHostHeader(""), /Invalid request hostname/);
});

test("does not accept an arbitrary host format", () => {
  assert.throws(() => hostnameFromHostHeader("https://scict.edossier.app"), /Invalid request hostname/);
});
