import { Request, Response, NextFunction } from "express";
import { verifyJwtToken, JwtPayload } from "../utils/token";
import { AppError } from "../utils/helpers/app-error";

// Extend Express Request interface to include authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Middleware to verify JWT authentication token
 * Looks for Bearer token in Authorization header or in cookies
 */
export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    let token: string | undefined;

    // Check Authorization header: Bearer <token>
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      throw new AppError("Authentication required. Please log in.", 401);
    }

    const payload = verifyJwtToken(token);
    req.user = payload;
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
 * Middleware to restrict access to ADMIN or AGENT roles
 */
export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  authenticate(req, _res, (err?: any) => {
    if (err) return next(err);

    const user = req.user;
    if (!user) {
      return next(new AppError("Authentication required.", 401));
    }

    const userRole = (user.role || "").toUpperCase();
    if (userRole !== "ADMIN" && userRole !== "AGENT") {
      return next(
        new AppError(
          "Forbidden: You do not have permissions to access this admin resource.",
          403
        )
      );
    }

    next();
  });
}

