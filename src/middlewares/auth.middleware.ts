import { Request, Response, NextFunction } from "express";
import { verifyJwtToken, JwtPayload } from "../utils/token";
import { AppError } from "../utils/helpers/app-error";
import { sessionTracker } from "../services/sessionTracker.service";
import { prisma } from "../database/prisma";

// Extend Express Request interface to include authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload & { iat?: number; exp?: number };
    }
  }
}

/**
 * Extract bearer token from Authorization header or HttpOnly cookie.
 */
export function extractTokenFromRequest(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  if (req.cookies && typeof req.cookies.token === "string" && req.cookies.token.trim()) {
    return req.cookies.token.trim();
  }
  return undefined;
}

/**
 * Middleware to verify JWT authentication token, check session revocation,
 * and verify the account is still ACTIVE.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractTokenFromRequest(req);

    if (!token) {
      throw new AppError("Authentication required. Please log in.", 401);
    }

    const payload = verifyJwtToken(token) as JwtPayload & { iat?: number; exp?: number };

    if (sessionTracker.isTokenRevoked(payload.userId, payload.iat)) {
      throw new AppError("Session has been logged out or terminated. Please log in again.", 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, accountStatus: true },
    });

    if (!user) {
      throw new AppError("Account no longer exists. Please log in again.", 401);
    }

    if (user.accountStatus !== "ACTIVE") {
      throw new AppError("Your account is not active. Please contact support.", 403);
    }

    req.user = {
      ...payload,
      email: user.email,
      role: user.role,
    };
    next();
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      next(new AppError("Session expired. Please log in again.", 401));
    } else if (error.name === "JsonWebTokenError") {
      next(new AppError("Invalid authentication token.", 401));
    } else {
      next(error);
    }
  }
}

/**
 * Middleware factory to restrict access to specific roles.
 */
export function requireRoles(...allowedRoles: string[]) {
  const normalized = new Set(allowedRoles.map((r) => r.toUpperCase()));
  return (req: Request, res: Response, next: NextFunction): void => {
    void authenticate(req, res, (err?: any) => {
      if (err) return next(err);

      const user = req.user;
      if (!user) {
        return next(new AppError("Authentication required.", 401));
      }

      const userRole = (user.role || "").toUpperCase();
      if (!normalized.has(userRole)) {
        return next(
          new AppError(
            "Forbidden: You do not have permission to access this resource.",
            403
          )
        );
      }

      next();
    });
  };
}

/**
 * Strictly restricts access to ADMIN role only.
 * Agents and regular users are rejected with 403.
 */
export const requireAdmin = requireRoles("ADMIN");

/**
 * Restricts access to ADMIN or AGENT roles (e.g., agent enquiry follow-up workflows).
 */
export const requireAdminOrAgent = requireRoles("ADMIN", "AGENT");


