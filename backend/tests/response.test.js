const test = require("node:test");
const assert = require("node:assert/strict");
const { buildResponse } = require("../utils/responseStruture.js");


test("success envelope includes data and timestamp", () => {
  const r = buildResponse({ success: true, message: "Done", data: { id: 1 } });

  assert.equal(r.success, true);

  assert.deepEqual(r.data, { id: 1 });

  assert.equal(r.errors, null);

  assert.ok(Number.isFinite(Date.parse(r.timestamp)));
});


test("error envelope excludes data and preserves errors", () => {
  const r = buildResponse({
    success: false,
    message: "Failed",
    data: { secret: true },
    errors: [{ field: "name" }],
  });

  assert.equal(r.data, null);

  assert.deepEqual(r.errors, [{ field: "name" }]);
});
