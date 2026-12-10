"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const prisma_1 = require("../database/prisma");
const email_service_1 = require("./email.service");
const password_1 = require("../utils/password");
const token_1 = require("../utils/token");
const app_error_1 = require("../utils/helpers/app-error");
class AuthService {
    prisma;
    emailService;
    constructor(prisma = prisma_1.prisma, emailService = email_service_1.emailService) {
        this.prisma = prisma;
        this.emailService = emailService;
    }
    /**
     * Signup API
     */
    async signup(data) {
        const existingUser = await this.prisma.user.findFirst({
            where: {
                OR: [
                    { email: data.email.toLowerCase() },
                    { mobile: data.mobile },
                ],
            },
        });
        if (existingUser) {
            if (existingUser.email.toLowerCase() === data.email.toLowerCase()) {
                throw new app_error_1.AppError("An account with this email address already exists", 409);
            }
            throw new app_error_1.AppError("An account with this mobile number already exists", 409);
        }
        const passwordHash = await (0, password_1.hashPassword)(data.password);
        const isAgent = (data.role || "").toUpperCase() === "AGENT";
        const user = await this.prisma.user.create({
            data: {
                name: data.name,
                email: data.email.toLowerCase(),
                mobile: data.mobile,
                role: isAgent ? "AGENT" : "USER",
                passwordHash,
                isEmailVerified: false,
                accountStatus: isAgent ? "PENDING_APPROVAL" : "PENDING_VERIFICATION",
            },
            select: {
                id: true,
                name: true,
                email: true,
                mobile: true,
                role: true,
                isEmailVerified: true,
                accountStatus: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        if (!isAgent) {
            const rawToken = node_crypto_1.default.randomBytes(32).toString("hex");
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
            await this.prisma.verificationToken.create({
                data: {
                    userId: user.id,
                    tokenHash: rawToken,
                    type: "EMAIL_VERIFICATION",
                    expiresAt,
                },
            });
            try {
                await this.emailService.sendUserVerificationEmail(user.email, user.name, rawToken);
            }
            catch (err) {
                console.error("Failed to send verification email:", err);
            }
            return {
                user,
                isAgent: false,
                message: "Signup successful. Please check your email to verify your account.",
            };
        }
        try {
            await this.emailService.sendAgentApprovalRequestEmail(user.name, user.email, user.createdAt);
        }
        catch (err) {
            console.error("Failed to send agent notification to admin:", err);
        }
        return {
            user,
            isAgent: true,
            message: "Agent application submitted successfully. Your account is pending administrator review.",
        };
    }
    /**
     * Verify Email API
     */
    async verifyEmail(token) {
        if (!token) {
            throw new app_error_1.AppError("Verification token is required", 400);
        }
        const tokenRecord = await this.prisma.verificationToken.findFirst({
            where: {
                OR: [
                    { tokenHash: token },
                    { tokenHash: (0, token_1.hashToken)(token) },
                ],
            },
            include: {
                user: true,
            },
        });
        if (!tokenRecord) {
            throw new app_error_1.AppError("Invalid verification token", 400);
        }
        if (tokenRecord.usedAt) {
            throw new app_error_1.AppError("This verification link has already been used", 400);
        }
        if (tokenRecord.expiresAt < new Date()) {
            throw new app_error_1.AppError("Verification token has expired. Please sign up again.", 400);
        }
        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: tokenRecord.userId },
                data: {
                    isEmailVerified: true,
                    accountStatus: "ACTIVE",
                },
            }),
            this.prisma.verificationToken.update({
                where: { id: tokenRecord.id },
                data: {
                    usedAt: new Date(),
                },
            }),
        ]);
        try {
            await this.emailService.sendWelcomeEmail(tokenRecord.user.email, tokenRecord.user.name);
        }
        catch (err) {
            console.error("Failed to send welcome email:", err);
        }
        return {
            message: "Email verified successfully. Welcome to RS Holidays!",
        };
    }
    /**
     * Login API
     */
    async login(data) {
        const user = await this.prisma.user.findUnique({
            where: { email: data.email.toLowerCase() },
        });
        if (!user) {
            throw new app_error_1.AppError("Invalid email or password", 401);
        }
        const isPasswordValid = await (0, password_1.comparePassword)(data.password, user.passwordHash);
        if (!isPasswordValid) {
            throw new app_error_1.AppError("Invalid email or password", 401);
        }
        if (!user.isEmailVerified) {
            throw new app_error_1.AppError("Please verify your email address before logging in", 403);
        }
        if (user.accountStatus !== "ACTIVE") {
            throw new app_error_1.AppError("Your account is currently not active", 403);
        }
        const token = (0, token_1.generateJwtToken)({
            userId: user.id,
            email: user.email,
            role: user.role,
        });
        const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            mobile: user.mobile,
            role: user.role,
            isEmailVerified: user.isEmailVerified,
            accountStatus: user.accountStatus,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
        return {
            token,
            user: safeUser,
        };
    }
    /**
     * Forgot Password API
     * 1. Finds user with existing email
     * 2. Generates secure reset token & stores in DB (1 hour expiry)
     * 3. Sends password reset link email
     */
    async forgotPassword(email) {
        if (!email) {
            throw new app_error_1.AppError("Email address is required", 400);
        }
        const cleanEmail = email.trim().toLowerCase();
        const user = await this.prisma.user.findUnique({
            where: { email: cleanEmail },
        });
        if (!user) {
            throw new app_error_1.AppError("No account found with this email address", 404);
        }
        // Invalidate any existing unused reset tokens for this user
        await this.prisma.verificationToken.updateMany({
            where: {
                userId: user.id,
                type: "PASSWORD_RESET",
                usedAt: null,
            },
            data: {
                usedAt: new Date(),
            },
        });
        // Generate unique raw token
        const rawToken = node_crypto_1.default.randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await this.prisma.verificationToken.create({
            data: {
                userId: user.id,
                tokenHash: rawToken,
                type: "PASSWORD_RESET",
                expiresAt,
            },
        });
        try {
            await this.emailService.sendForgotPasswordEmail(user.email, user.name, rawToken);
        }
        catch (err) {
            console.error("Failed to send forgot password email:", err);
        }
        return {
            success: true,
            message: "A password reset link has been sent to your email address.",
            ...(process.env.NODE_ENV !== "production" ? { debugToken: rawToken } : {}),
        };
    }
    /**
     * Verify Reset Token API
     * Checks if reset token is valid, unused, and not expired
     */
    async verifyResetToken(token) {
        if (!token) {
            throw new app_error_1.AppError("Reset token is required", 400);
        }
        const cleanToken = token.trim();
        const tokenRecord = await this.prisma.verificationToken.findFirst({
            where: {
                tokenHash: cleanToken,
                type: "PASSWORD_RESET",
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });
        if (!tokenRecord) {
            throw new app_error_1.AppError("Invalid or expired password reset link", 400);
        }
        if (tokenRecord.usedAt) {
            throw new app_error_1.AppError("This password reset link has already been used", 400);
        }
        if (tokenRecord.expiresAt < new Date()) {
            throw new app_error_1.AppError("This password reset link has expired. Please request a new one.", 400);
        }
        return {
            valid: true,
            email: tokenRecord.user.email,
            name: tokenRecord.user.name,
        };
    }
    /**
     * Reset Password API
     * Verifies token, hashes new password, updates user, marks token used, sends confirmation email
     */
    async resetPassword(token, newPassword) {
        if (!token) {
            throw new app_error_1.AppError("Reset token is required", 400);
        }
        if (!newPassword || newPassword.length < 6) {
            throw new app_error_1.AppError("New password must be at least 6 characters", 400);
        }
        const cleanToken = token.trim();
        const tokenRecord = await this.prisma.verificationToken.findFirst({
            where: {
                tokenHash: cleanToken,
                type: "PASSWORD_RESET",
            },
            include: {
                user: true,
            },
        });
        if (!tokenRecord) {
            throw new app_error_1.AppError("Invalid or expired password reset link", 400);
        }
        if (tokenRecord.usedAt) {
            throw new app_error_1.AppError("This password reset link has already been used", 400);
        }
        if (tokenRecord.expiresAt < new Date()) {
            throw new app_error_1.AppError("This password reset link has expired. Please request a new one.", 400);
        }
        const passwordHash = await (0, password_1.hashPassword)(newPassword);
        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: tokenRecord.userId },
                data: {
                    passwordHash,
                    updatedAt: new Date(),
                },
            }),
            this.prisma.verificationToken.update({
                where: { id: tokenRecord.id },
                data: {
                    usedAt: new Date(),
                },
            }),
        ]);
        try {
            await this.emailService.sendPasswordResetSuccessEmail(tokenRecord.user.email, tokenRecord.user.name);
        }
        catch (err) {
            console.error("Failed to send password reset success email:", err);
        }
        return {
            success: true,
            message: "Password changed successfully! You can now log in with your new password.",
        };
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
//# sourceMappingURL=auth.service.js.map