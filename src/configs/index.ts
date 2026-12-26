import "dotenv/config";

export interface ServerConfig {
  NODE_ENV: string;
  PORT: number;
  DATABASE_URL: string;
  BACKEND_URL: string;
  FRONTEND_URL: string;
  CORS_ORIGINS: string[];
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_USER: string;
  SMTP_PASS: string;
  SMTP_FROM: string;
  ADMIN_EMAIL: string;
  EMAIL_VERIFICATION_TOKEN_TTL_MINUTES: number;
}

const DEFAULT_DEV_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
];

function parseCorsOrigins(raw?: string, frontendUrl?: string): string[] {
  const result = new Set<string>();
  if (raw && raw.trim()) {
    raw
      .replace(/^["']|["']$/g, "")
      .split(",")
      .map((o) => o.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, ""))
      .filter((o) => o.length > 0 && o !== "*")
      .forEach((o) => result.add(o));
  }
  if (frontendUrl && frontendUrl.trim() && frontendUrl.trim() !== "*") {
    result.add(frontendUrl.trim().replace(/\/+$/, ""));
  }
  if (result.size === 0 || (process.env.NODE_ENV || "development") !== "production") {
    DEFAULT_DEV_ORIGINS.forEach((o) => result.add(o));
  }
  return Array.from(result);
}

const nodeEnv = process.env.NODE_ENV || "development";
const jwtSecret = process.env.JWT_SECRET || "";
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";

if (!jwtSecret || (nodeEnv === "production" && jwtSecret.length < 32)) {
  throw new Error(
    "FATAL: JWT_SECRET must be explicitly configured in .env (minimum 32 chars in production)."
  );
}

export const config: ServerConfig = {
  NODE_ENV: nodeEnv,
  PORT: Number(process.env.PORT) || 5000,
  DATABASE_URL: process.env.DATABASE_URL || "",
  BACKEND_URL: process.env.BACKEND_URL || "http://localhost:5000",
  FRONTEND_URL: frontendUrl,
  CORS_ORIGINS: parseCorsOrigins(process.env.CORS_ORIGINS, frontendUrl),
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  SMTP_FROM: process.env.SMTP_FROM || "no-reply@rsholidays.com",
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@rsholidays.com",
  EMAIL_VERIFICATION_TOKEN_TTL_MINUTES:
    Number(process.env.EMAIL_VERIFICATION_TOKEN_TTL_MINUTES) || 30,
};
