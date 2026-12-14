import { Router } from "express";
import {
  adminLogin,
  adminLogout,
  getAdminProfile,
  getAllUsers,
  approveAgent,
  rejectAgent,
  updateUserStatus,
  terminateUserSession,
} from "../controllers/adminAuth.controller";
import { requireAdmin } from "../middlewares/auth.middleware";

const router = Router();

// Admin Authentication Endpoints
router.post("/login", adminLogin);
router.post("/logout", adminLogout);
router.get("/me", requireAdmin, getAdminProfile);

// Legacy alias / convenience paths
router.post("/auth/login", adminLogin);
router.post("/auth/logout", adminLogout);
router.get("/auth/me", requireAdmin, getAdminProfile);

// Admin User & Agent Management Endpoints
router.get("/users", requireAdmin, getAllUsers);
router.patch("/agents/:id/approve", requireAdmin, approveAgent);
router.patch("/agents/:id/reject", requireAdmin, rejectAgent);
router.patch("/users/:id/status", requireAdmin, updateUserStatus);
router.post("/users/:id/logout", requireAdmin, terminateUserSession);

export default router;

