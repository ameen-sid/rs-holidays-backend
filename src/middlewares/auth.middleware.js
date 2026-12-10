"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.requireAdmin = requireAdmin;
const token_1 = require("../utils/token");
const app_error_1 = require("../utils/helpers/app-error");
/**
 * Middleware to verify JWT authentication token
 * Looks for Bearer token in Authorization header or in cookies
 */
function authenticate(req, _res, next) {
    try {
        let token;
        // Check Authorization header: Bearer <token>
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.split(" ")[1];
        }
        else if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }
        if (!token) {
            throw new app_error_1.AppError("Authentication required. Please log in.", 401);
        }
        const payload = (0, token_1.verifyJwtToken)(token);
        req.user = payload;
        next();
    }
    catch (error) {
        if (error.name === "TokenExpiredError") {
            next(new app_error_1.AppError("Session expired. Please log in again.", 401));
        }
        else if (error.name === "JsonWebTokenError") {
            next(new app_error_1.AppError("Invalid authentication token.", 401));
        }
        else {
            next(error);
        }
    }
}
/**
 * Middleware to restrict access to ADMIN or AGENT roles
 */
function requireAdmin(req, _res, next) {
    authenticate(req, _res, (err) => {
        if (err)
            return next(err);
        const user = req.user;
        if (!user) {
            return next(new app_error_1.AppError("Authentication required.", 401));
        }
        const userRole = (user.role || "").toUpperCase();
        if (userRole !== "ADMIN" && userRole !== "AGENT") {
            return next(new app_error_1.AppError("Forbidden: You do not have permissions to access this admin resource.", 403));
        }
        next();
    });
}
//# sourceMappingURL=auth.middleware.js.map