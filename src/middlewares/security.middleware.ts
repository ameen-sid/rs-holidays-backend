import { Request, Response, NextFunction } from "express";

/**
 * Helmet-equivalent HTTP security headers middleware.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
  keyPrefix?: string;
}

/**
 * Sliding/fixed-window in-memory rate limiter for auth and sensitive endpoints.
 * Disabled automatically when NODE_ENV === "test" unless explicitly enabled.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs,
    max,
    message = "Too many requests. Please try again later.",
    keyPrefix = "rl",
  } = options;
  const store = new Map<string, RateLimitEntry>();

  // Periodic cleanup to avoid unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [k, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(k);
      }
    }
  }, Math.max(windowMs, 60_000));
  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    if (process.env.NODE_ENV === "test" && process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true") {
      next();
      return;
    }

    const forwarded = req.headers["x-forwarded-for"];
    const ip =
      (typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() : undefined) ||
      req.ip ||
      req.socket?.remoteAddress ||
      "unknown";

    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const current = store.get(key);

    if (!current || current.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader("X-RateLimit-Limit", String(max));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - 1)));
      next();
      return;
    }

    current.count += 1;
    const remaining = Math.max(0, max - current.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (current.count > max) {
      const retryAfterSec = Math.ceil((current.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        success: false,
        message,
      });
      return;
    }

    next();
  };
}

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  keyPrefix: "auth",
  message: "Too many authentication attempts. Please wait 15 minutes and try again.",
});

export const passwordResetRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: "pwd-reset",
  message: "Too many password reset requests. Please try again later.",
});

export const enquiryRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: "enquiry",
  message: "Too many enquiry submissions. Please wait a few minutes and try again.",
});

export const uploadRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  keyPrefix: "upload",
  message: "Upload rate limit exceeded. Please try again shortly.",
});

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * CSRF Origin/Referer protection for cookie-authenticated state-changing requests.
 * When a request relies on the `token` cookie (without an explicit Bearer header),
 * the Origin or Referer header must match the configured trusted CORS_ORIGINS allowlist.
 */
export function createCsrfOriginGuard(allowedOrigins: Set<string>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const hasBearer = Boolean(req.headers.authorization?.startsWith("Bearer "));
    const hasCookieToken = Boolean(req.cookies?.token);

    if (!hasCookieToken || hasBearer) {
      next();
      return;
    }

    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;
    let candidateOrigin = "";

    if (typeof originHeader === "string" && originHeader.trim()) {
      candidateOrigin = originHeader.trim().replace(/\/+$/, "");
    } else if (typeof refererHeader === "string" && refererHeader.trim()) {
      try {
        candidateOrigin = new URL(refererHeader).origin.replace(/\/+$/, "");
      } catch {
        candidateOrigin = "";
      }
    }

    if (!candidateOrigin || !allowedOrigins.has(candidateOrigin)) {
      res.status(403).json({
        success: false,
        message: "Forbidden: Cross-site request blocked by CSRF origin validation.",
      });
      return;
    }

    next();
  };
}
