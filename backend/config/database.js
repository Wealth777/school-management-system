const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");
const env = require("./env.js");
const logger = require("../logger.js");
let pending;

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (pending) return pending;

  pending = mongoose
    .connect(env.DATABASE_URL, {
      serverSelectionTimeoutMS: 10000,
      autoIndex: !env.IS_PRODUCTION,
    })
    .then(async (c) => {
      const School = require("../models/School.js");
      const SchoolAdmin = require("../models/SchoolAdmin.js");
      const SchoolActivity = require("../models/SchoolActivity.js");
      const Proprietor = require("../models/Proprietor.js");
      const EmailVerification = require("../models/EmailVerification.js");
      await Promise.all([
        School.createIndexes(),
        SchoolAdmin.createIndexes(),
        SchoolActivity.createIndexes(),
        Proprietor.createIndexes(),
        EmailVerification.createIndexes(),
      ]);
      logger.info("MongoDB connection and school indexes established");
      return c.connection;
    })
    .catch((e) => {
      logger.error("MongoDB connection failed", {
        name: e.name,
        message: e.message,
      });
      throw e;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

mongoose.connection.on("disconnected", () =>
  logger.warn("MongoDB disconnected"),
);

mongoose.connection.on("error", (e) =>
  logger.error("MongoDB connection error", {
    name: e.name,
    message: e.message,
  }),
);

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info("MongoDB connection closed");
  }
}

const isDatabaseReady = () => mongoose.connection.readyState === 1;

module.exports = { connectDatabase, disconnectDatabase, isDatabaseReady };
