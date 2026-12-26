import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/helpers/app-error";
import logger from "../utils/logger";

// Prisma error codes that indicate client/validation issues (safe to surface)
const PRISMA_CLIENT_CODES = new Set([
  "P2000", "P2001", "P2002", "P2003", "P2004",
  "P2005", "P2006", "P2011", "P2012", "P2013",
  "P2014", "P2015", "P2018", "P2025",
]);

/**
 * Maps Prisma error codes to user-friendly messages.
 * Returns null if the error should be treated as a 500 (don't reveal details).
 */
function mapPrismaError(err: any): { status: number; message: string } | null {
  const code: string | undefined = err?.code;

  if (!code) return null;

  // Configuration / connection errors — never expose to client
  if (
    err.message?.includes("DATABASE_URL") ||
    err.message?.includes("datasource") ||
    err.message?.includes("connect") ||
    code.startsWith("P1") // P1xxx = Connection / environment errors
  ) {
    return null; // will become a generic 503
  }

  if (code === "P2002") {
    const field = err.meta?.target?.[0] ?? "field";
    return { status: 409, message: `An account with this ${field} already exists` };
  }

  if (code === "P2025") {
    return { status: 404, message: "Record not found" };
  }

  if (PRISMA_CLIENT_CODES.has(code)) {
    return { status: 400, message: "Invalid request data" };
  }

  return null;
}

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // 1. Known application errors — safe to surface as-is
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // 1b. Multer upload errors
  if (err?.name === "MulterError" || err?.message?.includes("Only JPEG, PNG")) {
    res.status(400).json({
      success: false,
      message: err.message || "Invalid file upload.",
    });
    return;
  }

  // 2. Prisma errors — map to safe messages
  if (err?.name === "PrismaClientKnownRequestError" || err?.code?.startsWith?.("P")) {
    const mapped = mapPrismaError(err);
    if (mapped) {
      res.status(mapped.status).json({ success: false, message: mapped.message });
      return;
    }
    // Connection / config errors
    logger.error("Database connection error", { code: err.code });
    res.status(503).json({
      success: false,
      message: "Service temporarily unavailable. Please try again later.",
    });
    return;
  }

  // 3. Prisma validation / init errors (missing DATABASE_URL etc.)
  if (
    err?.name === "PrismaClientInitializationError" ||
    err?.name === "PrismaClientValidationError" ||
    err?.message?.includes("DATABASE_URL") ||
    err?.message?.includes("datasource")
  ) {
    logger.error("Database configuration error", { name: err.name });
    res.status(503).json({
      success: false,
      message: "Service temporarily unavailable. Please try again later.",
    });
    return;
  }

  // 4. Fallback — log full error server-side, send generic message to client
  logger.error("Unhandled error", { name: err?.name, message: err?.message });
  res.status(500).json({
    success: false,
    message: "An unexpected error occurred. Please try again.",
  });
};
