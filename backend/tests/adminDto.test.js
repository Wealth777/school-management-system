const test = require("node:test");
const assert = require("node:assert/strict");
const { toAdminDTO } = require("../dtos/admin.dto.js");

test("Admin DTO returns a stable public response shape", () => {
  const admin = {
    _id: "admin-123",
    fullName: "Platform Owner",
    email: "owner@example.com",
    role: "platform_owner",
    status: "active",
    profile: { firstName: "Platform", lastName: "Owner", phoneNumber: "08000000000" },
    lastLoginAt: new Date("2026-01-01T10:00:00.000Z"),
    profileUpdatedAt: null,
    createdAt: new Date("2025-01-01T10:00:00.000Z"),
    updatedAt: new Date("2026-01-01T10:00:00.000Z"),
    passwordHash: "must-not-leak",
    refreshTokenHash: "must-not-leak",
    tokenVersion: 99,
  };

  const dto = toAdminDTO(admin);
  assert.equal(dto.id, "admin-123");
  assert.equal(dto.email, "owner@example.com");
  assert.equal(dto.profile.firstName, "Platform");
  assert.equal(dto.profile.middleName, null);
  assert.equal(dto.lastLoginAt, "2026-01-01T10:00:00.000Z");
  assert.equal(dto.profileCompleted, false);
  assert.equal("passwordHash" in dto, false);
  assert.equal("refreshTokenHash" in dto, false);
  assert.equal("tokenVersion" in dto, false);
});

test("Admin DTO safely handles a missing admin", () => {
  assert.equal(toAdminDTO(null), null);
});
