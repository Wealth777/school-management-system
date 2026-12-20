const env = require("../config/env.js");
const logger = require("../logger.js");
const { connectDatabase, disconnectDatabase } = require("../config/database.js");
const Admin = require("../models/Admin.js");
const { hashPassword } = require("../utils/password.js");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCredentials() {
  const name = (process.env.ADMIN_NAME || "").trim();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!name || name.length > 160) throw new Error("ADMIN_NAME is required and must not exceed 160 characters.");
  if (!EMAIL_RE.test(email) || email.length > 254) throw new Error("ADMIN_EMAIL must be a valid email address.");
  if (password.length < 12 || password.length > 128 || /replace-with|change_me/i.test(password)) {
    throw new Error("ADMIN_PASSWORD must be a unique password between 12 and 128 characters. Replace the example value first.");
  }
  return { name, email, password };
}

async function seedAdmin() {
  const credentials = readCredentials();
  await connectDatabase();
  await Admin.createIndexes();
  const existing = await Admin.findOne({}).select("_id email");
  if (existing) {
    logger.info("Platform Owner account already exists. No account or credential changes were made.");
    return { created: false, reason: "already_exists" };
  }

  const passwordHash = await hashPassword(credentials.password);
  try {
    const admin = await Admin.create({
      fullName: credentials.name,
      email: credentials.email,
      passwordHash,
      role: "platform_owner",
      status: "active",
      profile: {},
      profileCompleted: false,
    });
    logger.info("Initial Platform Owner account created", { adminId: String(admin._id), email: admin.email });
    return { created: true, adminId: String(admin._id) };
  } catch (error) {
    if (error.code === 11000) {
      const existingAfterConflict = await Admin.findOne({}).select("_id");
      if (existingAfterConflict) {
        logger.info("Platform Owner account already exists. No account or credential changes were made.");
        return { created: false, reason: "already_exists" };
      }
    }
    throw error;
  }
}

if (require.main === module) {
  (async () => {
    try {
      const result = await seedAdmin();
      if (result.created) logger.info("Admin seeding completed successfully.");
    } catch (error) {
      logger.error("Admin seeding failed", { message: error.message });
      process.exitCode = 1;
    } finally {
      try { await disconnectDatabase(); }
      catch (error) { logger.error("Failed to close MongoDB after Admin seeding", { message: error.message }); process.exitCode = 1; }
    }
  })();
}

module.exports = { seedAdmin, readCredentials };
