const test = require("node:test");
const assert = require("node:assert/strict");
const { isProfileComplete, REQUIRED_PROFILE_FIELDS } = require("../utils/adminProfile.js");

test("an empty profile is incomplete", () => {
  assert.equal(isProfileComplete({}), false);
});

test("all required profile fields are needed for completion", () => {
  const profile = Object.fromEntries(REQUIRED_PROFILE_FIELDS.map((field) => [field, "Provided"]));
  assert.equal(isProfileComplete(profile), true);
  delete profile.phoneNumber;
  assert.equal(isProfileComplete(profile), false);
});

test("optional profile fields do not affect completion", () => {
  const profile = Object.fromEntries(REQUIRED_PROFILE_FIELDS.map((field) => [field, "Provided"]));
  profile.middleName = "";
  profile.personalWebsiteUrl = "";
  assert.equal(isProfileComplete(profile), true);
});
