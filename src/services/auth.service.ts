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
  ) {}

  /**
   * Signup API:
   * 1. Validates user does not already exist
   * 2. Creates the user record
   * 3. Checks if user is an agent or regular user
   * 4. If regular user: creates token, saves to DB, sends verification email
   * 5. Returns response
   */
  async signup(data: SignupInput) {
    // Check if user already exists with this email or mobile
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

    // Hash password
    const passwordHash = await hashPassword(data.password);
    const isAgent = (data.role || "").toUpperCase() === "AGENT";

    // Create user in database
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

    // Check if user is agent or regular user
    if (!isAgent) {
      // If user is not agent: create a token with the userId
      const rawToken = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24-hour token expiry

      // Store token in database
      await this.prisma.verificationToken.create({
        data: {
          userId: user.id,
          tokenHash: rawToken,
          expiresAt,
        },
      });

      // Send verification email to the user email
      try {
        await this.emailService.sendUserVerificationEmail(user.email, user.name, rawToken);
      } catch (err) {
        console.error("Failed to send verification email:", err);
      }

      // Return the response
      return {
        user,
        isAgent: false,
        message: "Signup successful. Please check your email to verify your account.",
      };
    }

    // If user is agent, notify admin and hold for approval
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
   * Verify Email API:
   * 1. Checks if the token exists in DB
   * 2. Verifies token is not expired or already used
   * 3. Activates the user account (isEmailVerified = true, accountStatus = ACTIVE)
   * 4. Marks token as used
   * 5. Sends welcome email to the user
   */
  async verifyEmail(token: string) {
    if (!token) {
      throw new AppError("Verification token is required", 400);
    }

    // Check if the same token exists in the DB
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

    // Verify user and mark token as used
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

    // Print testing verification confirmation to console
    console.log("yes your email is verified");

    // Send welcome email to the verified user
    try {
      await this.emailService.sendWelcomeEmail(tokenRecord.user.email, tokenRecord.user.name);
    } catch (err) {
      console.error("Failed to send welcome email:", err);
    }

    return {
      message: "Email verified successfully. Welcome to RS Backend!",
    };
  }

  /**
   * Login API:
   * 1. Check if user exists by email
   * 2. Validate password
   * 3. Check if user is active & verified
   * 4. Generate JWT token
   * 5. Return token and user details
   */
  async login(data: LoginInput) {
    // 1. Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    // 2. Validate password
    const isPasswordValid = await comparePassword(data.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password", 401);
    }

    // 3. Check if user is active & verified
    if (!user.isEmailVerified) {
      throw new AppError("Please verify your email address before logging in", 403);
    }

    if (user.accountStatus !== "ACTIVE") {
      throw new AppError("Your account is currently not active", 403);
    }

    // 4. Generate token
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
}

export const authService = new AuthService();
