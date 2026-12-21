const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");


test("environment config applies development-safe defaults", () => {
  const r = spawnSync(
    process.execPath,
    [
      "-e",
      "const e=require('./config/env');process.stdout.write(JSON.stringify({port:e.PORT,prefix:e.API_PREFIX,rounds:e.BCRYPT_SALT_ROUNDS}))",
    ],
    {
      cwd: path.join(__dirname, ".."),
      env: {
        ...process.env,
        NODE_ENV: "test",
        JWT_SECRET: "test-secret-with-at-least-32-characters",
        DATABASE_URL: "mongodb://127.0.0.1/test",
      },
      encoding: "utf8",
    },
  );

  assert.equal(r.status, 0, r.stderr);

  assert.deepEqual(JSON.parse(r.stdout), {
    port: 5000,
    prefix: "/api/v1",
    rounds: 12,
  });
});
