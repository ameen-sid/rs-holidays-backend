import { Router } from "express";
import {
  signup,
  verifyEmail,
  login,
  logout,
  getMe,
  updateMe,
  heartbeat,
  forgotPassword,
  verifyResetToken,
  resetPassword,
} from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";
import {
  authRateLimiter,
  passwordResetRateLimiter,
} from "../middlewares/security.middleware";

const router = Router();

// Signup API
router.post("/signup", authRateLimiter, signup);

// Verify Email API
router.post("/verify-email", authRateLimiter, verifyEmail);
router.get("/verify-email", verifyEmail);

// Login / Logout / Profile / Live Session Heartbeat APIs
router.post("/login", authRateLimiter, login);
router.post("/logout", logout);
router.get("/me", authenticate, getMe);
router.put("/me", authenticate, updateMe);
router.post("/heartbeat", authenticate, heartbeat);

// Forgot Password API
router.post("/forgot-password", passwordResetRateLimiter, forgotPassword);

// Verify Password Reset Token API
router.get("/verify-reset-token", passwordResetRateLimiter, verifyResetToken);
router.post("/verify-reset-token", passwordResetRateLimiter, verifyResetToken);

// Reset Password API
router.post("/reset-password", passwordResetRateLimiter, resetPassword);

export default router;
