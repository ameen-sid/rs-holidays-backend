import { Request, Response, NextFunction } from "express";
import { JwtPayload } from "../utils/token";
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}
/**
 * Middleware to verify JWT authentication token
 * Looks for Bearer token in Authorization header or in cookies
 */
export declare function authenticate(req: Request, _res: Response, next: NextFunction): void;
/**
 * Middleware to restrict access to ADMIN or AGENT roles
 */
export declare function requireAdmin(req: Request, _res: Response, next: NextFunction): void;
//# sourceMappingURL=auth.middleware.d.ts.map