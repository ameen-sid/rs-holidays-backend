import { Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";
import { EmailService } from "../services/email.service";
export declare class AdminAuthController {
    private readonly prisma;
    private readonly emailService;
    constructor(prisma?: PrismaClient, emailService?: EmailService);
    /**
     * POST /api/admin/auth/login or /api/admin/login
     */
    adminLogin: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/admin/logout
     */
    adminLogout: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/admin/me
     */
    getAdminProfile: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/admin/users
     * Lists all registered users and agents with filtering and search
     */
    getAllUsers: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * PATCH /api/admin/agents/:id/approve
     * Admin approves an agent account
     */
    approveAgent: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * PATCH /api/admin/agents/:id/reject
     * Admin rejects an agent application
     */
    rejectAgent: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * PATCH /api/admin/users/:id/status
     * Suspend or reactivate any user/agent account
     */
    updateUserStatus: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/admin/users/:id/logout
     * Admin terminates a user's live logged-in session
     */
    terminateUserSession: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private handleError;
}
export declare const adminAuthController: AdminAuthController;
export declare const adminLogin: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const adminLogout: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getAdminProfile: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getAllUsers: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const approveAgent: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const rejectAgent: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const updateUserStatus: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const terminateUserSession: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export default adminAuthController;
//# sourceMappingURL=adminAuth.controller.d.ts.map