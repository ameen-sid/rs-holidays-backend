"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
require("dotenv/config");
exports.config = {
    PORT: Number(process.env.PORT) || 5000,
    DATABASE_URL: process.env.DATABASE_URL || "",
    BACKEND_URL: process.env.BACKEND_URL || "http://localhost:5000",
    FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
    JWT_SECRET: process.env.JWT_SECRET || "default_development_jwt_secret_key_12345",
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
    SMTP_HOST: process.env.SMTP_HOST || "",
    SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
    SMTP_USER: process.env.SMTP_USER || "",
    SMTP_PASS: process.env.SMTP_PASS || "",
    SMTP_FROM: process.env.SMTP_FROM || "no-reply@rsholidays.com",
    ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@rsholidays.com",
    EMAIL_VERIFICATION_TOKEN_TTL_MINUTES: Number(process.env.EMAIL_VERIFICATION_TOKEN_TTL_MINUTES) || 30,
};
//# sourceMappingURL=index.js.map