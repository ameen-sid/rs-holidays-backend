"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.verifyResetToken = exports.forgotPassword = exports.heartbeat = exports.logout = exports.login = exports.verifyEmail = exports.signup = exports.authController = exports.AuthController = void 0;
const zod_1 = require("zod");
const auth_service_1 = require("../services/auth.service");
const auth_validator_1 = require("../validators/auth.validator");
const app_error_1 = require("../utils/helpers/app-error");
const sessionTracker_service_1 = require("../services/sessionTracker.service");
class AuthController {
    authService;
    constructor(authService = auth_service_1.authService) {
        this.authService = authService;
    }
    /**
     * POST /api/auth/signup
     */
    signup = async (req, res, next) => {
        try {
            const validatedData = auth_validator_1.signupSchema.parse(req.body);
            const result = await this.authService.signup(validatedData);
            res.status(201).json({
                success: true,
                message: result.message,
                data: result.user,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/auth/verify-email
     * Gets token from req.body (or req.query fallback)
     */
    verifyEmail = async (req, res, next) => {
        try {
            const rawToken = req.body?.token || (typeof req.query?.token === "string" ? req.query.token : undefined);
            const { token } = auth_validator_1.verifyEmailSchema.parse({ token: rawToken });
            const result = await this.authService.verifyEmail(token);
            if (req.method === "GET" && req.accepts("html")) {
                res.status(200).send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Verified Successfully</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f0fdf4; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; color: #1f2937; }
    .card { background: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); text-align: center; max-width: 460px; width: 90%; }
    .badge { background: #d1fae5; color: #065f46; padding: 6px 14px; border-radius: 20px; font-weight: 600; font-size: 13px; display: inline-block; margin-bottom: 16px; }
    h1 { color: #047857; margin: 0 0 12px; font-size: 22px; }
    p { color: #4b5563; line-height: 1.6; margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Verified</div>
    <h1>Yes, your email is verified!</h1>
    <p>Welcome to RS Holidays. Your account is now active.</p>
  </div>
</body>
</html>
        `.trim());
                return;
            }
            res.status(200).json({
                success: true,
                message: result.message,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/auth/login
     */
    login = async (req, res, next) => {
        try {
            const validatedData = auth_validator_1.loginSchema.parse(req.body);
            const result = await this.authService.login(validatedData);
            sessionTracker_service_1.sessionTracker.recordLogin(result.user.id, req);
            res.cookie("token", result.token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 24 * 60 * 60 * 1000,
            });
            res.status(200).json({
                success: true,
                message: "Login successful",
                token: result.token,
                user: result.user,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/auth/logout
     */
    logout = async (req, res, next) => {
        try {
            const userId = req.user?.userId || Number(req.body?.userId);
            if (userId && !isNaN(userId)) {
                sessionTracker_service_1.sessionTracker.recordLogout(userId, false);
            }
            res.clearCookie("token", {
                httpOnly: true,
                sameSite: "lax",
            });
            res.status(200).json({
                success: true,
                message: "Logged out successfully",
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/auth/heartbeat
     * Keeps the user's live logged-in status fresh while active on the website
     */
    heartbeat = async (req, res, next) => {
        try {
            if (req.user?.userId) {
                sessionTracker_service_1.sessionTracker.recordHeartbeat(req.user.userId, req);
            }
            res.status(200).json({ success: true });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/auth/forgot-password
     */
    forgotPassword = async (req, res, next) => {
        try {
            const { email } = auth_validator_1.forgotPasswordSchema.parse(req.body);
            const result = await this.authService.forgotPassword(email);
            res.status(200).json({
                success: true,
                message: result.message,
                ...("debugToken" in result ? { debugToken: result.debugToken } : {}),
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET or POST /api/auth/verify-reset-token
     */
    verifyResetToken = async (req, res, next) => {
        try {
            const token = (req.body?.token || req.query?.token);
            const result = await this.authService.verifyResetToken(token);
            res.status(200).json({
                success: true,
                data: result,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/auth/reset-password
     */
    resetPassword = async (req, res, next) => {
        try {
            const { token, newPassword } = auth_validator_1.resetPasswordSchema.parse(req.body);
            const result = await this.authService.resetPassword(token, newPassword);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    handleError(error, res, next) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({
                success: false,
                message: error.issues[0]?.message || "Validation error",
                errors: error.issues,
            });
            return;
        }
        if (error instanceof app_error_1.AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
            return;
        }
        next(error);
    }
}
exports.AuthController = AuthController;
exports.authController = new AuthController();
exports.signup = exports.authController.signup;
exports.verifyEmail = exports.authController.verifyEmail;
exports.login = exports.authController.login;
exports.logout = exports.authController.logout;
exports.heartbeat = exports.authController.heartbeat;
exports.forgotPassword = exports.authController.forgotPassword;
exports.verifyResetToken = exports.authController.verifyResetToken;
exports.resetPassword = exports.authController.resetPassword;
exports.default = exports.authController;
//# sourceMappingURL=auth.controller.js.map