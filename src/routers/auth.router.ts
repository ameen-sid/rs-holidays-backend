import { Router } from "express";
import {
  signup,
  verifyEmail,
  login,
  logout,
  heartbeat,
  forgotPassword,
  verifyResetToken,
  resetPassword,
} from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

// Signup API
router.post("/signup", signup);

// Verify Email API
router.post("/verify-email", verifyEmail);
router.get("/verify-email", verifyEmail);

// Login / Logout / Live Session Heartbeat APIs
router.post("/login", login);
router.post("/logout", logout);
router.post("/heartbeat", authenticate, heartbeat);

// Forgot Password API
router.post("/forgot-password", forgotPassword);

// Verify Password Reset Token API
router.get("/verify-reset-token", verifyResetToken);
router.post("/verify-reset-token", verifyResetToken);

// Reset Password API
router.post("/reset-password", resetPassword);

export default router;
