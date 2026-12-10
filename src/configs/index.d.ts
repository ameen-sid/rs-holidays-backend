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
export declare const config: ServerConfig;
//# sourceMappingURL=index.d.ts.map