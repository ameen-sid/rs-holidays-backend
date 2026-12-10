"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const path_1 = __importDefault(require("path"));
const auth_router_1 = __importDefault(require("./routers/auth.router"));
const adminAuth_router_1 = __importDefault(require("./routers/adminAuth.router"));
const package_router_1 = __importDefault(require("./routers/package.router"));
const booking_router_1 = __importDefault(require("./routers/booking.router"));
const blog_router_1 = __importDefault(require("./routers/blog.router"));
const upload_router_1 = __importDefault(require("./routers/upload.router"));
const error_middleware_1 = require("./middlewares/error.middleware");
const configs_1 = require("./configs");
const app = (0, express_1.default)();
// Serve uploaded static files
app.use("/uploads", express_1.default.static(path_1.default.resolve(process.cwd(), "public", "uploads")));
// CORS configuration to allow requests from frontend (Next.js, Vite admin panel, etc.)
app.use((req, res, next) => {
    const origin = req.headers.origin || "*";
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    next();
});
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
// Health check — always works even without a DB
app.get("/api/health", (_req, res) => {
    res.json({
        success: true,
        message: "RS Holidays API is running",
        dbConfigured: Boolean(configs_1.config.DATABASE_URL),
        timestamp: new Date().toISOString(),
    });
});
// Main Auth routes (mounted at /api/auth and /api)
app.use("/api/auth", auth_router_1.default);
app.use("/api", auth_router_1.default);
app.use("/api/v1/auth", auth_router_1.default);
app.use("/api/v1", auth_router_1.default);
// Dedicated Admin Auth routes (/api/admin/auth/login, /api/admin/login, /api/admin/logout, /api/admin/me)
app.use("/api/admin/auth", adminAuth_router_1.default);
app.use("/api/admin", adminAuth_router_1.default);
app.use("/api/v1/admin/auth", adminAuth_router_1.default);
app.use("/api/v1/admin", adminAuth_router_1.default);
// Package CRUD & Specialized routes (/api/packages, /api/packages/luxury, etc.)
app.use("/api/packages", package_router_1.default);
app.use("/api/v1/packages", package_router_1.default);
// Booking CRUD & Filter routes (/api/bookings, /api/bookings/weekend, /api/bookings/last-minute, etc.)
app.use("/api/bookings", booking_router_1.default);
app.use("/api/v1/bookings", booking_router_1.default);
// Convenient alias for luxury packages
app.use("/api/luxury-packages", (_req, _res, next) => {
    _req.url = "/luxury" + (_req.url === "/" ? "" : _req.url);
    (0, package_router_1.default)(_req, _res, next);
});
// Blog CRUD routes (/api/blogs)
app.use("/api/blogs", blog_router_1.default);
app.use("/api/v1/blogs", blog_router_1.default);
// File Upload routes (/api/upload, /api/upload/single, /api/upload/multiple)
app.use("/api/upload", upload_router_1.default);
app.use("/api/v1/upload", upload_router_1.default);
// Global Error Handler
app.use(error_middleware_1.errorHandler);
const PORT = configs_1.config.PORT;
if (process.env.NODE_ENV !== "test") {
    app.listen(PORT, () => {
        console.log(`\nServer is running on http://localhost:${PORT}`);
        console.log(`Health check: http://localhost:${PORT}/api/health`);
        if (!configs_1.config.DATABASE_URL) {
            console.warn("\nWARNING: DATABASE_URL is not set in your .env file.");
            console.warn("All database operations will fail until you configure it.");
            console.warn("Edit rs-holidays-backend/.env and add your SQL Server connection string.\n");
        }
        else {
            console.log("Database URL configured");
        }
        if (!configs_1.config.SMTP_HOST) {
            console.warn("SMTP not configured — verification emails will not be sent");
        }
    });
}
exports.default = app;
//# sourceMappingURL=server.js.map