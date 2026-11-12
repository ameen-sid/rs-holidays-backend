import { Router } from "express";
import {
  signup,
  verifyEmail,
  login,
  forgotPassword,
  verifyResetToken,
  resetPassword,
} from "../controllers/auth.controller";

const router = Router();

// Signup API
router.post("/signup", signup);

// Verify Email API
router.post("/verify-email", verifyEmail);
router.get("/verify-email", verifyEmail);

// Login API
router.post("/login", login);

// Forgot Password API
router.post("/forgot-password", forgotPassword);

// Verify Password Reset Token API
router.get("/verify-reset-token", verifyResetToken);
router.post("/verify-reset-token", verifyResetToken);

// Reset Password API
router.post("/reset-password", resetPassword);

export default router;
