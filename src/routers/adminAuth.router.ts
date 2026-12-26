import { Router } from "express";
import {
  adminLogin,
  adminLogout,
  getAdminProfile,
  getDashboardStats,
  getAllUsers,
  getUserById,
  approveAgent,
  rejectAgent,
  updateUserStatus,
  terminateUserSession,
} from "../controllers/adminAuth.controller";
import { requireAdmin } from "../middlewares/auth.middleware";
import { authRateLimiter } from "../middlewares/security.middleware";

const router = Router();

// Admin Authentication Endpoints
router.post("/login", authRateLimiter, adminLogin);
router.post("/logout", adminLogout);
router.get("/me", requireAdmin, getAdminProfile);

// Legacy alias / convenience paths
router.post("/auth/login", authRateLimiter, adminLogin);
router.post("/auth/logout", adminLogout);
router.get("/auth/me", requireAdmin, getAdminProfile);

// Admin Dashboard Analytics (Strictly ADMIN-only)
router.get("/dashboard/stats", requireAdmin, getDashboardStats);

// Admin User & Agent Management Endpoints (Strictly ADMIN-only)
router.get("/users", requireAdmin, getAllUsers);
router.get("/users/:id", requireAdmin, getUserById);
router.patch("/agents/:id/approve", requireAdmin, approveAgent);
router.patch("/agents/:id/reject", requireAdmin, rejectAgent);
router.patch("/users/:id/status", requireAdmin, updateUserStatus);
router.post("/users/:id/logout", requireAdmin, terminateUserSession);

export default router;

