import pino from "pino";
import { loggerConfig } from "src/server/config/logger";

export const loggerOptions: pino.LoggerOptions = {
  level: loggerConfig.level,
  timestamp: pino.stdTimeFunctions.isoTime,
  ...loggerConfig.pretty ? {
    transport: { target: "pino-pretty" },
  } : {},
};

export const logger = pino(loggerOptions);
