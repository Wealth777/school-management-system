const mongoose = require("mongoose");
const env = require("../../config/env.js");

async function migrate() {
  await mongoose.connect(env.DATABASE_URL, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const collection = mongoose.connection.collection("schools");
    const indexes = await collection.indexes();
    const legacyEmailIndex = indexes.find(
      (index) => index.name === "email_1" && index.unique === true,
    );

    if (legacyEmailIndex) {
      await collection.dropIndex(legacyEmailIndex.name);
      process.stdout.write("Dropped legacy unique school email index.\n");
    } else {
      process.stdout.write("No legacy unique school email index found.\n");
    }
  } finally {
    await mongoose.disconnect();
  }
}

migrate().catch((error) => {
  process.stderr.write("School email index migration failed: " + error.message + "\n");
  process.exitCode = 1;
});
