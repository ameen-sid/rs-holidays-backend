import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service";
export declare class AuthController {
    private readonly authService;
    constructor(authService?: AuthService);
    /**
     * POST /api/auth/signup
     */
    signup: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/auth/verify-email
     * Gets token from req.body (or req.query fallback)
     */
    verifyEmail: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/auth/login
     */
    login: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/auth/logout
     */
    logout: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/auth/heartbeat
     * Keeps the user's live logged-in status fresh while active on the website
     */
    heartbeat: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/auth/forgot-password
     */
    forgotPassword: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET or POST /api/auth/verify-reset-token
     */
    verifyResetToken: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * POST /api/auth/reset-password
     */
    resetPassword: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private handleError;
}
export declare const authController: AuthController;
export declare const signup: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const verifyEmail: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const login: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const logout: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const heartbeat: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const forgotPassword: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const verifyResetToken: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const resetPassword: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export default authController;
//# sourceMappingURL=auth.controller.d.ts.map