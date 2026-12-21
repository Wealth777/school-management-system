const dns = require("node:dns");

dns.setServers([
  "8.8.8.8",
  "1.1.1.1"
]);

const http = require("node:http");
const app = require("./app.js");
const env = require("./config/env.js");
const logger = require("./logger.js");
const { connectDatabase, disconnectDatabase } = require("./config/database.js");

let server,
  closing = false;

async function startServer() {
  await connectDatabase();

  server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(env.PORT, resolve);
  });

  logger.info(
    env.APP_NAME +
      " listening on port " +
      env.PORT +
      " in " +
      env.NODE_ENV +
      " mode",
  );

  return server;
}

async function shutdown(signal, code = 0) {
  if (closing) return;

  closing = true;

  logger.info(signal + " received. Graceful shutdown started.");

  const timer = setTimeout(() => {
    logger.error("Graceful shutdown timed out");
    process.exit(1);
  }, 10000);

  timer.unref();

  try {
    if (server && server.listening)
      await new Promise((resolve, reject) =>
        server.close((e) => (e ? reject(e) : resolve())),
      );

    await disconnectDatabase();

    clearTimeout(timer);

    logger.info("Shutdown completed");

    process.exit(code);

  } catch (e) {
    logger.error("Shutdown failed", { message: e.message });

    process.exit(1);
  }
}

if (require.main === module) {
  startServer().catch(async (e) => {
    logger.error("Application startup failed", {
      message: e.message,
      stack: e.stack,
    });

    try {
      await disconnectDatabase();
    } catch (cleanup) {
      logger.error("Database cleanup failed", { message: cleanup.message });
    }

    process.exit(1);
  });

  process.on("SIGTERM", () => shutdown("SIGTERM"));

  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection", {
      message: (reason && reason.message) || String(reason),
    });

    shutdown("unhandledRejection", 1);
  });

  process.on("uncaughtException", (e) => {
    logger.error("Uncaught exception", { message: e.message, stack: e.stack });

    shutdown("uncaughtException", 1);
  });
}


module.exports = { startServer, shutdown };
