import winston from "winston";

const REDACT_KEYS = new Set([
  "password",
  "passwordhash",
  "newpassword",
  "currentpassword",
  "token",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "cookie",
  "secret",
  "jwt_secret",
  "smtp_pass",
  "database_url",
]);

function redactObject(obj: unknown, depth = 0): unknown {
  if (depth > 5 || obj === null || obj === undefined) return obj;
  if (typeof obj !== "object") return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => redactObject(item, depth + 1));
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (REDACT_KEYS.has(key.toLowerCase())) {
      result[key] = "[REDACTED]";
    } else {
      result[key] = redactObject(value, depth + 1);
    }
  }
  return result;
}

const redactFormat = winston.format((info) => {
  return redactObject(info) as winston.Logform.TransformableInfo;
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "debug"),
  format: winston.format.combine(
    winston.format.timestamp(),
    redactFormat(),
    winston.format.errors({ stack: process.env.NODE_ENV !== "production" }),
    winston.format.json()
  ),
  defaultMeta: { service: "rs-holidays-backend" },
  transports: [
    new winston.transports.Console({
      silent: process.env.NODE_ENV === "test",
      format:
        process.env.NODE_ENV === "production"
          ? winston.format.json()
          : winston.format.combine(
              winston.format.colorize(),
              winston.format.printf(({ level, message, timestamp, ...meta }) => {
                const rest = Object.keys(meta).filter((k) => k !== "service").length
                  ? ` ${JSON.stringify(meta)}`
                  : "";
                return `${timestamp} [${level}]: ${message}${rest}`;
              })
            ),
    }),
  ],
});

export default logger;
