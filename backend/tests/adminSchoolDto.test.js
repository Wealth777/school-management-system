const test = require("node:test");
const assert = require("node:assert/strict");
const { toSchoolSummaryDTO, toSchoolDetailsDTO, toSchoolStatisticsDTO } = require("../dtos/admin/adminSchool.dto.js");

test("school summary DTO exposes only approved public fields", () => {
  const dto = toSchoolSummaryDTO({
    _id: "school-1", schoolId: "SCH-123", name: "Green School",
    email: "school@example.com", phoneNumber: "08000000000",
    registrationStatus: "pending", status: "active",
    registrationSource: "admin_created",
    configuration: { categories: ["primary"] },
    passwordHash: "never-return", createdAt: new Date("2026-01-01T00:00:00Z"),
  });
  assert.equal(dto.id, "school-1");
  assert.equal(dto.registrationStatus, "pending");
  assert.equal("passwordHash" in dto, false);
});

test("school details DTO excludes administrator credentials", () => {
  const dto = toSchoolDetailsDTO(
    { _id: "school-1", schoolId: "SCH-123", name: "Green School", email: "school@example.com", phoneNumber: "08000000000", status: "active", registrationStatus: "pending", registrationSource: "admin_created" },
    { _id: "admin-1", fullName: "School Admin", email: "admin@example.com", status: "invited", passwordHash: "secret" },
  );
  assert.equal(dto.administrator.email, "admin@example.com");
  assert.equal("passwordHash" in dto.administrator, false);
});

test("statistics DTO returns a stable zero-filled response", () => {
  assert.deepEqual(toSchoolStatisticsDTO({}), {
    totalSchools: 0, activeSchools: 0, suspendedSchools: 0, deactivatedSchools: 0,
    pendingRegistrations: 0, approvedRegistrations: 0, rejectedRegistrations: 0,
    selfRegisteredSchools: 0, adminCreatedSchools: 0, registeredThisMonth: 0,
  });
});
