"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.terminateUserSession = exports.updateUserStatus = exports.rejectAgent = exports.approveAgent = exports.getAllUsers = exports.getAdminProfile = exports.adminLogout = exports.adminLogin = exports.adminAuthController = exports.AdminAuthController = void 0;
const zod_1 = require("zod");
const prisma_1 = require("../database/prisma");
const password_1 = require("../utils/password");
const token_1 = require("../utils/token");
const app_error_1 = require("../utils/helpers/app-error");
const auth_validator_1 = require("../validators/auth.validator");
const email_service_1 = require("../services/email.service");
const sessionTracker_service_1 = require("../services/sessionTracker.service");
class AdminAuthController {
    prisma;
    emailService;
    constructor(prisma = prisma_1.prisma, emailService = email_service_1.emailService) {
        this.prisma = prisma;
        this.emailService = emailService;
    }
    /**
     * POST /api/admin/auth/login or /api/admin/login
     */
    adminLogin = async (req, res, next) => {
        try {
            const validatedData = auth_validator_1.loginSchema.parse(req.body);
            const user = await this.prisma.user.findUnique({
                where: { email: validatedData.email.toLowerCase() },
            });
            if (!user) {
                throw new app_error_1.AppError("Invalid email or password", 401);
            }
            const isPasswordValid = await (0, password_1.comparePassword)(validatedData.password, user.passwordHash);
            if (!isPasswordValid) {
                throw new app_error_1.AppError("Invalid email or password", 401);
            }
            const userRole = (user.role || "").toUpperCase();
            if (userRole !== "ADMIN" && userRole !== "AGENT") {
                throw new app_error_1.AppError("Access denied: This portal is reserved for administrators and authorized agents only.", 403);
            }
            if (userRole === "AGENT" && user.accountStatus !== "ACTIVE") {
                throw new app_error_1.AppError("Your agent application is currently pending administrator verification.", 403);
            }
            const token = (0, token_1.generateJwtToken)({
                userId: user.id,
                email: user.email,
                role: user.role,
            });
            sessionTracker_service_1.sessionTracker.recordLogin(user.id, req);
            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: 24 * 60 * 60 * 1000,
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
            res.status(200).json({
                success: true,
                message: "Admin login successful",
                token,
                user: safeUser,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/admin/logout
     */
    adminLogout = async (req, res, next) => {
        try {
            const userId = req.user?.userId;
            if (userId) {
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
     * GET /api/admin/me
     */
    getAdminProfile = async (req, res, next) => {
        try {
            const authUser = req.user;
            if (!authUser || !authUser.userId) {
                throw new app_error_1.AppError("Unauthorized", 401);
            }
            const user = await this.prisma.user.findUnique({
                where: { id: authUser.userId },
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
            if (!user) {
                throw new app_error_1.AppError("Admin user not found", 404);
            }
            const role = (user.role || "").toUpperCase();
            if (role !== "ADMIN" && role !== "AGENT") {
                throw new app_error_1.AppError("Access denied: Not an administrator", 403);
            }
            res.status(200).json({
                success: true,
                user,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/admin/users
     * Lists all registered users and agents with filtering and search
     */
    getAllUsers = async (req, res, next) => {
        try {
            const page = Math.max(1, Number(req.query.page) || 1);
            const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
            const skip = (page - 1) * limit;
            const roleFilter = typeof req.query.role === "string" ? req.query.role.toUpperCase() : "ALL";
            const statusFilter = typeof req.query.status === "string" ? req.query.status.toUpperCase() : "ALL";
            const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
            const where = {};
            if (roleFilter !== "ALL") {
                where.role = roleFilter;
            }
            if (statusFilter !== "ALL") {
                where.accountStatus = statusFilter;
            }
            if (search) {
                where.OR = [
                    { name: { contains: search } },
                    { email: { contains: search } },
                    { mobile: { contains: search } },
                ];
            }
            const [users, total, pendingAgentsCount, totalAgentsCount, totalTouristsCount, allWebsiteUserIds] = await Promise.all([
                this.prisma.user.findMany({
                    where,
                    skip,
                    take: limit,
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        mobile: true,
                        role: true,
                        isEmailVerified: true,
                        accountStatus: true,
                        approvedAt: true,
                        approvedBy: true,
                        rejectedAt: true,
                        rejectionReason: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                }),
                this.prisma.user.count({ where }),
                this.prisma.user.count({
                    where: {
                        role: "AGENT",
                        accountStatus: "PENDING_APPROVAL",
                    },
                }),
                this.prisma.user.count({ where: { role: "AGENT" } }),
                this.prisma.user.count({ where: { role: "USER" } }),
                this.prisma.user.findMany({
                    where: { role: { in: ["USER", "AGENT"] } },
                    select: { id: true, accountStatus: true },
                }),
            ]);
            const enrichedUsers = users.map((u) => {
                const session = sessionTracker_service_1.sessionTracker.getSession(u.id);
                return {
                    ...u,
                    userType: u.role === "AGENT" ? "Agent" : u.role === "ADMIN" ? "Admin" : "Tourist",
                    isLoggedIn: session.isLoggedIn,
                    sessionStatus: session.sessionStatus,
                    lastLoginAt: session.lastLoginAt,
                    lastActiveAt: session.lastActiveAt,
                    ipAddress: session.ipAddress,
                    device: session.device,
                    deviceType: session.deviceType,
                    os: session.os,
                    loginHistory: session.loginHistory,
                };
            });
            const loggedInCount = allWebsiteUserIds.filter((u) => sessionTracker_service_1.sessionTracker.getSession(u.id).isLoggedIn).length;
            const suspendedCount = allWebsiteUserIds.filter((u) => u.accountStatus === "SUSPENDED").length;
            res.status(200).json({
                success: true,
                data: enrichedUsers,
                stats: {
                    total,
                    totalRegisteredWebsiteUsers: allWebsiteUserIds.length,
                    loggedInCount,
                    pendingAgentsCount,
                    totalAgentsCount,
                    totalUsersCount: totalTouristsCount,
                    totalTouristsCount,
                    suspendedCount,
                },
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit) || 1,
                },
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * PATCH /api/admin/agents/:id/approve
     * Admin approves an agent account
     */
    approveAgent = async (req, res, next) => {
        try {
            const agentId = Number(req.params.id);
            if (!agentId || isNaN(agentId)) {
                throw new app_error_1.AppError("Invalid agent ID", 400);
            }
            const authUser = req.user;
            const adminId = authUser?.userId || null;
            const agent = await this.prisma.user.findUnique({
                where: { id: agentId },
            });
            if (!agent) {
                throw new app_error_1.AppError("Agent not found", 404);
            }
            if (agent.role !== "AGENT") {
                throw new app_error_1.AppError("User is not an agent", 400);
            }
            const updatedAgent = await this.prisma.user.update({
                where: { id: agentId },
                data: {
                    accountStatus: "ACTIVE",
                    isEmailVerified: true,
                    approvedAt: new Date(),
                    approvedBy: adminId,
                    rejectedAt: null,
                    rejectionReason: null,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    mobile: true,
                    role: true,
                    accountStatus: true,
                    approvedAt: true,
                },
            });
            try {
                await this.emailService.sendAgentVerifiedEmail(agent.email, agent.name);
            }
            catch (err) {
                console.error("Failed to send agent verified email:", err);
            }
            res.status(200).json({
                success: true,
                message: `Agent ${agent.name} (${agent.email}) verified and approved successfully!`,
                data: updatedAgent,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * PATCH /api/admin/agents/:id/reject
     * Admin rejects an agent application
     */
    rejectAgent = async (req, res, next) => {
        try {
            const agentId = Number(req.params.id);
            if (!agentId || isNaN(agentId)) {
                throw new app_error_1.AppError("Invalid agent ID", 400);
            }
            const reason = req.body?.reason || "Application did not meet partner agency requirements";
            const agent = await this.prisma.user.findUnique({
                where: { id: agentId },
            });
            if (!agent) {
                throw new app_error_1.AppError("Agent not found", 404);
            }
            const updatedAgent = await this.prisma.user.update({
                where: { id: agentId },
                data: {
                    accountStatus: "REJECTED",
                    rejectedAt: new Date(),
                    rejectionReason: reason,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    accountStatus: true,
                    rejectedAt: true,
                    rejectionReason: true,
                },
            });
            res.status(200).json({
                success: true,
                message: `Agent application for ${agent.name} has been rejected.`,
                data: updatedAgent,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * PATCH /api/admin/users/:id/status
     * Suspend or reactivate any user/agent account
     */
    updateUserStatus = async (req, res, next) => {
        try {
            const userId = Number(req.params.id);
            const newStatus = req.body?.status?.toUpperCase();
            if (!userId || isNaN(userId)) {
                throw new app_error_1.AppError("Invalid user ID", 400);
            }
            if (!["ACTIVE", "SUSPENDED", "PENDING_APPROVAL", "REJECTED"].includes(newStatus)) {
                throw new app_error_1.AppError("Invalid account status", 400);
            }
            const updatedUser = await this.prisma.user.update({
                where: { id: userId },
                data: { accountStatus: newStatus },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    accountStatus: true,
                },
            });
            res.status(200).json({
                success: true,
                message: `User status updated to ${newStatus}`,
                data: updatedUser,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * POST /api/admin/users/:id/logout
     * Admin terminates a user's live logged-in session
     */
    terminateUserSession = async (req, res, next) => {
        try {
            const userId = Number(req.params.id);
            if (!userId || isNaN(userId)) {
                throw new app_error_1.AppError("Invalid user ID", 400);
            }
            sessionTracker_service_1.sessionTracker.recordLogout(userId, true);
            res.status(200).json({
                success: true,
                message: "User session terminated successfully",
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
                message: "Validation error",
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
exports.AdminAuthController = AdminAuthController;
exports.adminAuthController = new AdminAuthController();
exports.adminLogin = exports.adminAuthController.adminLogin;
exports.adminLogout = exports.adminAuthController.adminLogout;
exports.getAdminProfile = exports.adminAuthController.getAdminProfile;
exports.getAllUsers = exports.adminAuthController.getAllUsers;
exports.approveAgent = exports.adminAuthController.approveAgent;
exports.rejectAgent = exports.adminAuthController.rejectAgent;
exports.updateUserStatus = exports.adminAuthController.updateUserStatus;
exports.terminateUserSession = exports.adminAuthController.terminateUserSession;
exports.default = exports.adminAuthController;
//# sourceMappingURL=adminAuth.controller.js.map