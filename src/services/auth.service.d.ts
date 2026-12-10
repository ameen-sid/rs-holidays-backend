import { PrismaClient } from "@prisma/client";
import { EmailService } from "./email.service";
import { SignupInput, LoginInput } from "../validators/auth.validator";
export declare class AuthService {
    private readonly prisma;
    private readonly emailService;
    constructor(prisma?: PrismaClient, emailService?: EmailService);
    /**
     * Signup API
     */
    signup(data: SignupInput): Promise<{
        user: {
            accountStatus: string;
            createdAt: Date;
            email: string;
            id: number;
            isEmailVerified: boolean;
            mobile: string;
            name: string;
            role: string;
            updatedAt: Date;
        };
        isAgent: boolean;
        message: string;
    }>;
    /**
     * Verify Email API
     */
    verifyEmail(token: string): Promise<{
        message: string;
    }>;
    /**
     * Login API
     */
    login(data: LoginInput): Promise<{
        token: string;
        user: {
            id: number;
            name: string;
            email: string;
            mobile: string;
            role: string;
            isEmailVerified: true;
            accountStatus: string;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    /**
     * Forgot Password API
     * 1. Finds user with existing email
     * 2. Generates secure reset token & stores in DB (1 hour expiry)
     * 3. Sends password reset link email
     */
    forgotPassword(email: string): Promise<{
        success: boolean;
        message: string;
        debugToken?: string;
    }>;
    /**
     * Verify Reset Token API
     * Checks if reset token is valid, unused, and not expired
     */
    verifyResetToken(token: string): Promise<{
        valid: boolean;
        email: string;
        name: string;
    }>;
    /**
     * Reset Password API
     * Verifies token, hashes new password, updates user, marks token used, sends confirmation email
     */
    resetPassword(token: string, newPassword: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
export declare const authService: AuthService;
//# sourceMappingURL=auth.service.d.ts.map