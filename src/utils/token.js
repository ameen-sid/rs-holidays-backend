"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCryptoToken = generateCryptoToken;
exports.hashToken = hashToken;
exports.generateJwtToken = generateJwtToken;
exports.verifyJwtToken = verifyJwtToken;
const node_crypto_1 = __importDefault(require("node:crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const configs_1 = require("../configs");
/**
 * Generate a cryptographically secure random token and its SHA-256 hash.
 * Only the hash should ever be stored in the database.
 */
function generateCryptoToken() {
    const rawToken = node_crypto_1.default.randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);
    return { rawToken, tokenHash };
}
/**
 * Hash a raw token with SHA-256
 */
function hashToken(rawToken) {
    return node_crypto_1.default.createHash("sha256").update(rawToken).digest("hex");
}
/**
 * Generate a signed JWT
 */
function generateJwtToken(payload) {
    return jsonwebtoken_1.default.sign(payload, configs_1.config.JWT_SECRET, {
        expiresIn: configs_1.config.JWT_EXPIRES_IN,
    });
}
/**
 * Verify a signed JWT
 */
function verifyJwtToken(token) {
    return jsonwebtoken_1.default.verify(token, configs_1.config.JWT_SECRET);
}
//# sourceMappingURL=token.js.map