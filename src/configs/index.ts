import "dotenv/config";

export interface ServerConfig {
  PORT: number;
  DATABASE_URL: string;
  BACKEND_URL: string;
  FRONTEND_URL: string;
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

export const config: ServerConfig = {
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL || "",
  BACKEND_URL: process.env.BACKEND_URL || "http://localhost:3000",
  FRONTEND_URL: process.env.FRONTEND_URL || `${process.env.BACKEND_URL || "http://localhost:3000"}/api/auth`,
  JWT_SECRET: process.env.JWT_SECRET || "default_development_jwt_secret_key_12345",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  SMTP_FROM: process.env.SMTP_FROM || "no-reply@rsbackend.com",
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@rsbackend.com",
  EMAIL_VERIFICATION_TOKEN_TTL_MINUTES: Number(process.env.EMAIL_VERIFICATION_TOKEN_TTL_MINUTES) || 30,
};