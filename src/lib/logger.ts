type LogLevel = "info" | "warn" | "error";
type LogValue = string | number | boolean | null;
type LogContext = Record<string, LogValue | undefined>;

function writeLog(level: LogLevel, event: string, context: LogContext = {}) {
  const record = Object.fromEntries(
    Object.entries({ timestamp: new Date().toISOString(), level, event, ...context })
      .filter((entry): entry is [string, Exclude<typeof entry[1], undefined>] => entry[1] !== undefined),
  );
  const message = JSON.stringify(record);
  if (level === "error") console.error(message);
  else if (level === "warn") console.warn(message);
  else console.info(message);
}

const logger = {
  info: (event: string, context?: LogContext) => writeLog("info", event, context),
  warn: (event: string, context?: LogContext) => writeLog("warn", event, context),
  error: (event: string, context?: LogContext) => writeLog("error", event, context),
};

export { logger };
