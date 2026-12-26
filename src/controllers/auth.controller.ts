import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { AuthService, authService as defaultAuthService } from "../services/auth.service";
import {
  signupSchema,
  verifyEmailSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validator";
import { AppError } from "../utils/helpers/app-error";
import { sessionTracker } from "../services/sessionTracker.service";
import { extractTokenFromRequest } from "../middlewares/auth.middleware";
import { verifyJwtToken } from "../utils/token";
import { prisma } from "../database/prisma";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150).optional(),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, "Please enter a valid mobile number")
    .optional(),
});

export class AuthController {
  constructor(private readonly authService: AuthService = defaultAuthService) {}

  /**
   * POST /api/auth/signup
   */
  signup = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validatedData = signupSchema.parse(req.body);
      const result = await this.authService.signup(validatedData);

      res.status(201).json({
        success: true,
        message: result.message,
        data: result.user,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/auth/verify-email
   * Gets token from req.body (or req.query fallback)
   */
  verifyEmail = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const rawToken = req.body?.token || (typeof req.query?.token === "string" ? req.query.token : undefined);
      const { token } = verifyEmailSchema.parse({ token: rawToken });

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
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/auth/login
   */
  login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await this.authService.login(validatedData);

      sessionTracker.recordLogin(result.user.id, req);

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
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/auth/logout
   * Revokes only the authenticated caller's session (never trusts arbitrary body userId).
   */
  logout = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      let userId = req.user?.userId;
      if (!userId) {
        const token = extractTokenFromRequest(req);
        if (token) {
          try {
            const payload = verifyJwtToken(token);
            userId = payload.userId;
          } catch {
            // Invalid/expired token — still clear cookie safely
          }
        }
      }
      if (userId && !isNaN(userId)) {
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
   * GET /api/auth/me
   * Returns the authenticated user's profile.
   */
  getMe = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        throw new AppError("Authentication required.", 401);
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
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
        throw new AppError("User not found.", 404);
      }

      res.status(200).json({
        success: true,
        user,
        data: user,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PUT /api/auth/me
   * Updates the authenticated user's own profile (name, mobile).
   */
  updateMe = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        throw new AppError("Authentication required.", 401);
      }

      const parsed = updateProfileSchema.parse(req.body);
      const updateData: { name?: string; mobile?: string } = {};
      if (parsed.name !== undefined) updateData.name = parsed.name;
      if (parsed.mobile !== undefined) {
        const existingMobile = await prisma.user.findFirst({
          where: { mobile: parsed.mobile, NOT: { id: userId } },
          select: { id: true },
        });
        if (existingMobile) {
          throw new AppError("This mobile number is already registered to another account.", 409);
        }
        updateData.mobile = parsed.mobile;
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: updateData,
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

      res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user: updated,
        data: updated,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/auth/heartbeat
   * Keeps the user's live logged-in status fresh while active on the website
   */
  heartbeat = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (req.user?.userId) {
        sessionTracker.recordHeartbeat(req.user.userId, req);
      }
      res.status(200).json({ success: true });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/auth/forgot-password
   */
  forgotPassword = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { email } = forgotPasswordSchema.parse(req.body);
      const result = await this.authService.forgotPassword(email);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET or POST /api/auth/verify-reset-token
   */
  verifyResetToken = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const token = (req.body?.token || req.query?.token) as string;
      const result = await this.authService.verifyResetToken(token);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/auth/reset-password
   */
  resetPassword = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { token, newPassword } = resetPasswordSchema.parse(req.body);
      const result = await this.authService.resetPassword(token, newPassword);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  private handleError(error: any, res: Response, next: NextFunction): void {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Validation error",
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

export const authController = new AuthController();
export const signup = authController.signup;
export const verifyEmail = authController.verifyEmail;
export const login = authController.login;
export const logout = authController.logout;
export const getMe = authController.getMe;
export const updateMe = authController.updateMe;
export const heartbeat = authController.heartbeat;
export const forgotPassword = authController.forgotPassword;
export const verifyResetToken = authController.verifyResetToken;
export const resetPassword = authController.resetPassword;
export default authController;
