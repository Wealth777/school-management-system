const app = require("./app.js");
const env  = require("./config/env.js");
const  logger = require ("./logger.js");

const server = app.listen(env.PORT, () => {
  logger.info(
    `${env.APP_NAME} running on port ${env.PORT} in ${env.NODE_ENV} mode`
  );
});

const shutdown = (signal) => {
  logger.info(`${signal} received. Shutting down server...`);

  server.close((error) => {
    if (error) {
      logger.error(error);
      process.exit(1);
    }

    logger.info("Server closed successfully");
    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

server.on("error", (error) => {
  logger.error("Server startup error", error);

  if (error.code === "EADDRINUSE") {
    logger.error(`Port ${env.PORT} is already in use`);
  }

  process.exit(1);
});