require("dotenv").config();
const { connectDatabase, disconnectDatabase } = require("../../config/database.js");
const School = require("../../models/School.js");
const { normalizeSchoolSlug } = require("../../utils/schoolIdentity.js");

async function migrateSchoolSlugs() {
  await connectDatabase();
  const cursor = School.find({
    $or: [{ schoolSlug: null }, { schoolSlug: { $exists: false } }],
  }).select("_id schoolId name abbreviation").cursor();

  let updated = 0;
  for await (const school of cursor) {
    if (!school.abbreviation) {
      throw new Error("School " + school.schoolId + " has no abbreviation. Assign one before running this migration.");
    }
    const schoolSlug = normalizeSchoolSlug(school.abbreviation);
    const conflict = await School.findOne({ schoolSlug, _id: { $ne: school._id } }).select("_id schoolId");
    if (conflict) {
      throw new Error(
        "Slug conflict for " + school.schoolId + " and " + conflict.schoolId +
        " (" + schoolSlug + "). Resolve the abbreviation conflict manually, then rerun.",
      );
    }
    await School.updateOne(
      { _id: school._id, $or: [{ schoolSlug: null }, { schoolSlug: { $exists: false } }] },
      { $set: { schoolSlug } },
      { runValidators: true },
    );
    updated += 1;
  }

  await School.collection.createIndex(
    { schoolSlug: 1 },
    { unique: true, partialFilterExpression: { schoolSlug: { $type: "string" } }, name: "unique_school_slug" },
  );
  return updated;
}

if (require.main === module) {
  migrateSchoolSlugs()
    .then((count) => {
      process.stdout.write("Backfilled " + count + " school portal slugs.\n");
      return disconnectDatabase();
    })
    .catch(async (error) => {
      process.stderr.write("School slug migration failed: " + error.message + "\n");
      try { await disconnectDatabase(); } catch {}
      process.exitCode = 1;
    });
}

module.exports = { migrateSchoolSlugs };
