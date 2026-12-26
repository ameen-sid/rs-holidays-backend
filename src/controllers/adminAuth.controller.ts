import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma as defaultPrisma } from "../database/prisma";
import { PrismaClient, Prisma } from "@prisma/client";
import { comparePassword } from "../utils/password";
import { generateJwtToken } from "../utils/token";
import { AppError } from "../utils/helpers/app-error";
import { loginSchema } from "../validators/auth.validator";
import { emailService as defaultEmailService, EmailService } from "../services/email.service";
import { sessionTracker } from "../services/sessionTracker.service";
import { extractTokenFromRequest } from "../middlewares/auth.middleware";
import { verifyJwtToken } from "../utils/token";

export class AdminAuthController {
  constructor(
    private readonly prisma: PrismaClient = defaultPrisma,
    private readonly emailService: EmailService = defaultEmailService
  ) {}

  /**
   * POST /api/admin/auth/login or /api/admin/login
   */
  adminLogin = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validatedData = loginSchema.parse(req.body);

      const user = await this.prisma.user.findUnique({
        where: { email: validatedData.email.toLowerCase() },
      });

      if (!user) {
        throw new AppError("Invalid email or password", 401);
      }

      const isPasswordValid = await comparePassword(
        validatedData.password,
        user.passwordHash
      );

      if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
      }

      const userRole = (user.role || "").toUpperCase();
      if (userRole !== "ADMIN") {
        throw new AppError(
          "Access denied: This portal is strictly reserved for administrators only.",
          403
        );
      }

      if (user.accountStatus !== "ACTIVE") {
        throw new AppError(
          "Your administrator account is not active.",
          403
        );
      }

      const token = generateJwtToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      sessionTracker.recordLogin(user.id, req);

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
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/admin/logout
   */
  adminLogout = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      let userId = (req as any).user?.userId;
      if (!userId) {
        const token = extractTokenFromRequest(req);
        if (token) {
          try {
            userId = verifyJwtToken(token).userId;
          } catch {
            // Ignore invalid/expired token on logout
          }
        }
      }
      if (userId) {
        sessionTracker.recordLogout(userId, false);
      }

      res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });

      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/admin/me
   */
  getAdminProfile = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authUser = (req as any).user;
      if (!authUser || !authUser.userId) {
        throw new AppError("Unauthorized", 401);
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
        throw new AppError("Admin user not found", 404);
      }

      const role = (user.role || "").toUpperCase();
      if (role !== "ADMIN") {
        throw new AppError("Access denied: Not an administrator", 403);
      }

      res.status(200).json({
        success: true,
        user,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/admin/users
   * Lists all registered users and agents with filtering and search
   */
  getAllUsers = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
      const skip = (page - 1) * limit;

      const roleFilter = typeof req.query.role === "string" ? req.query.role.toUpperCase() : "ALL";
      const statusFilter = typeof req.query.status === "string" ? req.query.status.toUpperCase() : "ALL";
      const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

      const where: Prisma.UserWhereInput = {};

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
        const session = sessionTracker.getSession(u.id);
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

      const loggedInCount = allWebsiteUserIds.filter((u) => sessionTracker.getSession(u.id).isLoggedIn).length;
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
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PATCH /api/admin/agents/:id/approve
   * Admin approves an agent account
   */
  approveAgent = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const agentId = Number(req.params.id);
      if (!agentId || isNaN(agentId)) {
        throw new AppError("Invalid agent ID", 400);
      }

      const authUser = (req as any).user;
      const adminId = authUser?.userId || null;

      const agent = await this.prisma.user.findUnique({
        where: { id: agentId },
      });

      if (!agent) {
        throw new AppError("Agent not found", 404);
      }

      if (agent.role !== "AGENT") {
        throw new AppError("User is not an agent", 400);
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
      } catch (err) {
        console.error("Failed to send agent verified email:", err);
      }

      res.status(200).json({
        success: true,
        message: `Agent ${agent.name} (${agent.email}) verified and approved successfully!`,
        data: updatedAgent,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PATCH /api/admin/agents/:id/reject
   * Admin rejects an agent application
   */
  rejectAgent = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const agentId = Number(req.params.id);
      if (!agentId || isNaN(agentId)) {
        throw new AppError("Invalid agent ID", 400);
      }

      const reason = req.body?.reason || "Application did not meet partner agency requirements";

      const agent = await this.prisma.user.findUnique({
        where: { id: agentId },
      });

      if (!agent) {
        throw new AppError("Agent not found", 404);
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
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PATCH /api/admin/users/:id/status
   * Suspend or reactivate any user/agent account
   */
  updateUserStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = Number(req.params.id);
      const newStatus = req.body?.status?.toUpperCase();

      if (!userId || isNaN(userId)) {
        throw new AppError("Invalid user ID", 400);
      }

      if (!["ACTIVE", "SUSPENDED", "PENDING_APPROVAL", "REJECTED"].includes(newStatus)) {
        throw new AppError("Invalid account status", 400);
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
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/admin/dashboard/stats
   * Aggregated real KPIs for the Admin Dashboard (no fake/estimated metrics)
   */
  getDashboardStats = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const now = new Date();
      const [
        totalPackages,
        activePackages,
        totalDepartures,
        activeDepartures,
        customerBookingGroups,
        revenueAgg,
        enquiryGroups,
        totalCoupons,
        activeCoupons,
        couponUsageAgg,
        totalUsers,
        totalAgents,
        activeAgents,
        pendingAgents,
        recentBookings,
        recentEnquiries,
        agentPerformanceRaw,
      ] = await Promise.all([
        this.prisma.allPackages.count(),
        this.prisma.allPackages.count({ where: { isActive: true } }),
        this.prisma.booking.count(),
        this.prisma.booking.count({
          where: { status: { in: ["OPEN", "FAST_FILLING"] } },
        }),
        this.prisma.customerBooking.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
        this.prisma.customerBooking.aggregate({
          where: { status: { not: "CANCELLED" } },
          _sum: { totalAmount: true, discountAmount: true },
          _count: { _all: true },
        }),
        this.prisma.enquiry.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
        this.prisma.discountCoupon.count(),
        this.prisma.discountCoupon.count({
          where: { isActive: true, validUntil: { gte: now } },
        }),
        this.prisma.discountCoupon.aggregate({
          _sum: { usageLimit: true },
        }),
        this.prisma.user.count({ where: { role: "USER" } }),
        this.prisma.user.count({ where: { role: "AGENT" } }),
        this.prisma.user.count({
          where: { role: "AGENT", accountStatus: "ACTIVE" },
        }),
        this.prisma.user.count({
          where: { role: "AGENT", accountStatus: "PENDING_APPROVAL" },
        }),
        this.prisma.customerBooking.findMany({
          take: 8,
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { id: true, name: true, email: true } },
            package: { select: { id: true, packageName: true, toPlace: true } },
            departure: { select: { id: true, departureTime: true } },
          },
        }),
        this.prisma.enquiry.findMany({
          take: 8,
          orderBy: { createdAt: "desc" },
          include: {
            package: { select: { id: true, packageName: true } },
            assignedAgent: { select: { id: true, name: true, email: true } },
          },
        }),
        this.prisma.user.findMany({
          where: { role: "AGENT" },
          select: {
            id: true,
            name: true,
            email: true,
            accountStatus: true,
            assignedEnquiries: {
              select: { id: true, status: true },
            },
          },
          take: 20,
        }),
      ]);

      const bookingStatusMap: Record<string, number> = {};
      let totalCustomerBookings = 0;
      for (const row of customerBookingGroups) {
        bookingStatusMap[row.status] = row._count._all;
        totalCustomerBookings += row._count._all;
      }

      const enquiryStatusMap: Record<string, number> = {};
      let totalEnquiries = 0;
      for (const row of enquiryGroups) {
        enquiryStatusMap[row.status] = row._count._all;
        totalEnquiries += row._count._all;
      }

      const agentPerformance = agentPerformanceRaw.map((ag) => {
        const assigned = ag.assignedEnquiries.length;
        const resolved = ag.assignedEnquiries.filter(
          (e) => e.status === "RESOLVED" || e.status === "CLOSED"
        ).length;
        return {
          id: ag.id,
          name: ag.name,
          email: ag.email,
          accountStatus: ag.accountStatus,
          assignedEnquiries: assigned,
          resolvedEnquiries: resolved,
          resolutionRate: assigned > 0 ? Math.round((resolved / assigned) * 100) : 0,
        };
      });

      res.status(200).json({
        success: true,
        data: {
          packages: {
            total: totalPackages,
            active: activePackages,
            inactive: totalPackages - activePackages,
          },
          departures: {
            total: totalDepartures,
            active: activeDepartures,
          },
          customerBookings: {
            total: totalCustomerBookings,
            confirmed: bookingStatusMap["CONFIRMED"] || 0,
            pending: bookingStatusMap["PENDING"] || 0,
            completed: bookingStatusMap["COMPLETED"] || 0,
            cancelled: bookingStatusMap["CANCELLED"] || 0,
            bookedRevenue: Number(revenueAgg._sum.totalAmount || 0),
            totalDiscountsGiven: Number(revenueAgg._sum.discountAmount || 0),
          },
          enquiries: {
            total: totalEnquiries,
            newCount: enquiryStatusMap["NEW"] || 0,
            assignedCount: enquiryStatusMap["ASSIGNED"] || 0,
            inProgressCount: enquiryStatusMap["IN_PROGRESS"] || 0,
            followUpCount: enquiryStatusMap["FOLLOW_UP"] || 0,
            resolvedCount:
              (enquiryStatusMap["RESOLVED"] || 0) + (enquiryStatusMap["CLOSED"] || 0),
          },
          coupons: {
            total: totalCoupons,
            active: activeCoupons,
            totalRedemptions: couponUsageAgg._sum.usageLimit || 0,
          },
          users: {
            totalCustomers: totalUsers,
            totalAgents,
            activeAgents,
            pendingAgents,
          },
          agentPerformance,
          recentBookings,
          recentEnquiries,
        },
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/admin/users/:id
   * Detailed user view including customer booking history & enquiries
   */
  getUserById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = Number(req.params.id);
      if (!userId || isNaN(userId)) {
        throw new AppError("Invalid user ID", 400);
      }

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          mobile: true,
          role: true,
          isEmailVerified: true,
          accountStatus: true,
          approvedAt: true,
          rejectedAt: true,
          rejectionReason: true,
          createdAt: true,
          updatedAt: true,
          customerBookings: {
            orderBy: { createdAt: "desc" },
            take: 50,
            include: {
              package: { select: { id: true, packageName: true, toPlace: true } },
              departure: { select: { id: true, departureTime: true, departurePlace: true } },
            },
          },
          submittedEnquiries: {
            orderBy: { createdAt: "desc" },
            take: 25,
          },
          assignedEnquiries: {
            orderBy: { createdAt: "desc" },
            take: 25,
          },
        },
      });

      if (!user) {
        throw new AppError("User not found", 404);
      }

      const session = sessionTracker.getSession(user.id);

      res.status(200).json({
        success: true,
        data: {
          ...user,
          isLoggedIn: session.isLoggedIn,
          sessionStatus: session.sessionStatus,
          lastLoginAt: session.lastLoginAt,
          loginHistory: session.loginHistory,
        },
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/admin/users/:id/logout
   * Admin terminates a user's live logged-in session
   */
  terminateUserSession = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = Number(req.params.id);
      if (!userId || isNaN(userId)) {
        throw new AppError("Invalid user ID", 400);
      }

      sessionTracker.recordLogout(userId, true);

      res.status(200).json({
        success: true,
        message: "User session terminated successfully",
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  private handleError(error: any, res: Response, next: NextFunction): void {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.issues,
      });
      return;
    }

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export const adminAuthController = new AdminAuthController();
export const adminLogin = adminAuthController.adminLogin;
export const adminLogout = adminAuthController.adminLogout;
export const getAdminProfile = adminAuthController.getAdminProfile;
export const getDashboardStats = adminAuthController.getDashboardStats;
export const getAllUsers = adminAuthController.getAllUsers;
export const getUserById = adminAuthController.getUserById;
export const approveAgent = adminAuthController.approveAgent;
export const rejectAgent = adminAuthController.rejectAgent;
export const updateUserStatus = adminAuthController.updateUserStatus;
export const terminateUserSession = adminAuthController.terminateUserSession;
export default adminAuthController;
