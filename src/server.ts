import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import authRouter from "./routers/auth.router";
import adminAuthRouter from "./routers/adminAuth.router";
import packageRouter from "./routers/package.router";
import bookingRouter from "./routers/booking.router";
import customerBookingRouter from "./routers/customerBooking.router";
import couponRouter from "./routers/coupon.router";
import blogRouter from "./routers/blog.router";
import uploadRouter from "./routers/upload.router";
import { errorHandler } from "./middlewares/error.middleware";
import { config } from "./configs";
// import cors from "cors"

const app = express();

// app.use(cors({
//   "origin": process.env.CORS_ORIGINS,
//   "methods": "GET,PUT,PATCH,POST,DELETE",
//   "preflightContinue": false,
//   "optionsSuccessStatus": 204
// }))

// Serve uploaded static files
app.use("/uploads", express.static(path.resolve(process.cwd(), "public", "uploads")));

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

app.use(express.json());
app.use(cookieParser());

// Health check — always works even without a DB
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "RS Holidays API is running",
    dbConfigured: Boolean(config.DATABASE_URL),
    timestamp: new Date().toISOString(),
  });
});

// Main Auth routes (mounted at /api/auth and /api)
app.use("/api/auth", authRouter);
app.use("/api", authRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1", authRouter);

// Dedicated Admin Auth routes (/api/admin/auth/login, /api/admin/login, /api/admin/logout, /api/admin/me)
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin", adminAuthRouter);
app.use("/api/v1/admin/auth", adminAuthRouter);
app.use("/api/v1/admin", adminAuthRouter);

// Package CRUD & Specialized routes (/api/packages, /api/packages/luxury, etc.)
app.use("/api/packages", packageRouter);
app.use("/api/v1/packages", packageRouter);

// Booking CRUD & Filter routes (/api/bookings, /api/bookings/weekend, /api/bookings/last-minute, etc.)
app.use("/api/bookings", bookingRouter);
app.use("/api/v1/bookings", bookingRouter);

// Customer Booking Review & CRUD routes (/api/customer-bookings)
app.use("/api/customer-bookings", customerBookingRouter);
app.use("/api/v1/customer-bookings", customerBookingRouter);

// Discount Coupon CRUD & Validation routes (/api/coupons)
app.use("/api/coupons", couponRouter);
app.use("/api/v1/coupons", couponRouter);

// Convenient alias for luxury packages
app.use("/api/luxury-packages", (_req, _res, next) => {
  _req.url = "/luxury" + (_req.url === "/" ? "" : _req.url);
  packageRouter(_req, _res, next);
});

// Blog CRUD routes (/api/blogs)
app.use("/api/blogs", blogRouter);
app.use("/api/v1/blogs", blogRouter);

// File Upload routes (/api/upload, /api/upload/single, /api/upload/multiple)
app.use("/api/upload", uploadRouter);
app.use("/api/v1/upload", uploadRouter);

// Global Error Handler
app.use(errorHandler);

const PORT = config.PORT;

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`\nServer is running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);

    if (!config.DATABASE_URL) {
      console.warn("\nWARNING: DATABASE_URL is not set in your .env file.");
      console.warn("All database operations will fail until you configure it.");
      console.warn("Edit rs-holidays-backend/.env and add your SQL Server connection string.\n");
    } else {
      console.log("Database URL configured");
    }

    if (!config.SMTP_HOST) {
      console.warn("SMTP not configured — verification emails will not be sent");
    }
  });
}

export default app;
