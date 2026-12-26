import crypto from "node:crypto";
import { prisma as defaultPrisma } from "../database/prisma";
import { PrismaClient } from "@prisma/client";
import { EmailService, emailService as defaultEmailService } from "./email.service";
import { hashPassword, comparePassword } from "../utils/password";
import { hashToken, generateJwtToken } from "../utils/token";
import { AppError } from "../utils/helpers/app-error";
import { SignupInput, LoginInput } from "../validators/auth.validator";

export class AuthService {
  constructor(
    private readonly prisma: PrismaClient = defaultPrisma,
    private readonly emailService: EmailService = defaultEmailService
  ) { }

  /**
   * Signup API
   */
  async signup(data: SignupInput) {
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
        throw new AppError("An account with this email address already exists", 409);
      }
      throw new AppError("An account with this mobile number already exists", 409);
    }

    const passwordHash = await hashPassword(data.password);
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
      const rawToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await this.prisma.verificationToken.create({
        data: {
          userId: user.id,
          tokenHash: hashedToken,
          type: "EMAIL_VERIFICATION",
          expiresAt,
        },
      });

      try {
        await this.emailService.sendUserVerificationEmail(user.email, user.name, rawToken);
      } catch (err) {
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
    } catch (err) {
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
  async verifyEmail(token: string) {
    if (!token) {
      throw new AppError("Verification token is required", 400);
    }

    const tokenRecord = await this.prisma.verificationToken.findFirst({
      where: {
        OR: [
          { tokenHash: token },
          { tokenHash: hashToken(token) },
        ],
      },
      include: {
        user: true,
      },
    });

    if (!tokenRecord) {
      throw new AppError("Invalid verification token", 400);
    }

    if (tokenRecord.usedAt) {
      throw new AppError("This verification link has already been used", 400);
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new AppError("Verification token has expired. Please sign up again.", 400);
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
    } catch (err) {
      console.error("Failed to send welcome email:", err);
    }

    return {
      message: "Email verified successfully. Welcome to RS Holidays!",
    };
  }

  /**
   * Login API
   */
  async login(data: LoginInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isPasswordValid = await comparePassword(data.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password", 401);
    }

    if (!user.isEmailVerified) {
      throw new AppError("Please verify your email address before logging in", 403);
    }

    if (user.accountStatus !== "ACTIVE") {
      throw new AppError("Your account is currently not active", 403);
    }

    const token = generateJwtToken({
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
  async forgotPassword(email: string) {
    if (!email) {
      throw new AppError("Email address is required", 400);
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      // Return generic success response to prevent account/email enumeration
      return {
        success: true,
        message: "If an account with that email exists, a password reset link has been sent.",
      };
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

    // Generate unique raw token & store only its SHA-256 hash
    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash: hashedToken,
        type: "PASSWORD_RESET",
        expiresAt,
      },
    });

    try {
      await this.emailService.sendForgotPasswordEmail(user.email, user.name, rawToken);
    } catch (err) {
      console.error("Failed to send forgot password email:", err);
    }

    return {
      success: true,
      message: "A password reset link has been sent to your email address.",
    };
  }

  /**
   * Verify Reset Token API
   * Checks if reset token is valid, unused, and not expired
   */
  async verifyResetToken(token: string) {
    if (!token) {
      throw new AppError("Reset token is required", 400);
    }

    const cleanToken = token.trim();
    const hashedToken = hashToken(cleanToken);
    const tokenRecord = await this.prisma.verificationToken.findFirst({
      where: {
        type: "PASSWORD_RESET",
        OR: [{ tokenHash: hashedToken }, { tokenHash: cleanToken }],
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
      throw new AppError("Invalid or expired password reset link", 400);
    }

    if (tokenRecord.usedAt) {
      throw new AppError("This password reset link has already been used", 400);
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new AppError("This password reset link has expired. Please request a new one.", 400);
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
  async resetPassword(token: string, newPassword: string) {
    if (!token) {
      throw new AppError("Reset token is required", 400);
    }

    if (!newPassword || newPassword.length < 6) {
      throw new AppError("New password must be at least 6 characters", 400);
    }

    const cleanToken = token.trim();
    const hashedToken = hashToken(cleanToken);
    const tokenRecord = await this.prisma.verificationToken.findFirst({
      where: {
        type: "PASSWORD_RESET",
        OR: [{ tokenHash: hashedToken }, { tokenHash: cleanToken }],
      },
      include: {
        user: true,
      },
    });

    if (!tokenRecord) {
      throw new AppError("Invalid or expired password reset link", 400);
    }

    if (tokenRecord.usedAt) {
      throw new AppError("This password reset link has already been used", 400);
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new AppError("This password reset link has expired. Please request a new one.", 400);
    }

    const passwordHash = await hashPassword(newPassword);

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
      await this.emailService.sendPasswordResetSuccessEmail(
        tokenRecord.user.email,
        tokenRecord.user.name
      );
    } catch (err) {
      console.error("Failed to send password reset success email:", err);
    }

    return {
      success: true,
      message: "Password changed successfully! You can now log in with your new password.",
    };
  }
}

export const authService = new AuthService();
