
import morgan from "morgan";
import logger from "../logger.js";

const stream = {
  write: (message) => logger.http(message.trim()),
};

const httpLogger = morgan(
  ":method :url :status :response-time ms - :res[content-length]",
  { stream }
);

export default httpLogger;