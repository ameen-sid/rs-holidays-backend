export interface JwtPayload {
    userId: number;
    email: string;
    role: string;
}
/**
 * Generate a cryptographically secure random token and its SHA-256 hash.
 * Only the hash should ever be stored in the database.
 */
export declare function generateCryptoToken(): {
    rawToken: string;
    tokenHash: string;
};
/**
 * Hash a raw token with SHA-256
 */
export declare function hashToken(rawToken: string): string;
/**
 * Generate a signed JWT
 */
export declare function generateJwtToken(payload: JwtPayload): string;
/**
 * Verify a signed JWT
 */
export declare function verifyJwtToken(token: string): JwtPayload;
//# sourceMappingURL=token.d.ts.map