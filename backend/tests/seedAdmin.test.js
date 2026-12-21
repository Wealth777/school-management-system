const test = require("node:test");
const assert = require("node:assert/strict");
const { readCredentials } = require("../scripts/seedAdmin.js");

test("seed credentials are normalized and validated", () => {
  const previous = {
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  };
  process.env.ADMIN_NAME = " Platform Owner ";
  process.env.ADMIN_EMAIL = " OWNER@EXAMPLE.COM ";
  process.env.ADMIN_PASSWORD = "a-unique-long-password-2026";
  try {
    assert.deepEqual(readCredentials(), {
      name: "Platform Owner",
      email: "owner@example.com",
      password: "a-unique-long-password-2026",
    });
  } finally {
    for (const [key, value] of Object.entries({ ADMIN_NAME: previous.name, ADMIN_EMAIL: previous.email, ADMIN_PASSWORD: previous.password })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("seed credentials reject the example password placeholder", () => {
  const previous = { name: process.env.ADMIN_NAME, email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
  process.env.ADMIN_NAME = "Platform Owner";
  process.env.ADMIN_EMAIL = "owner@example.com";
  process.env.ADMIN_PASSWORD = "replace-with-a-unique-password-of-at-least-12-characters";
  try { assert.throws(() => readCredentials(), /ADMIN_PASSWORD/); }
  finally {
    for (const [key, value] of Object.entries({ ADMIN_NAME: previous.name, ADMIN_EMAIL: previous.email, ADMIN_PASSWORD: previous.password })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
