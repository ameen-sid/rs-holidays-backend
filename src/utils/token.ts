import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../configs";

export interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

/**
 * Generate a cryptographically secure random token and its SHA-256 hash.
 * Only the hash should ever be stored in the database.
 */
export function generateCryptoToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Hash a raw token with SHA-256
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Generate a signed JWT
 */
export function generateJwtToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as any,
  });
}

/**
 * Verify a signed JWT
 */
export function verifyJwtToken(token: string): JwtPayload {
  return jwt.verify(token, config.JWT_SECRET) as JwtPayload;
}
