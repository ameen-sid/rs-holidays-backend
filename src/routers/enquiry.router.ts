import { Router } from "express";
import {
  createEnquiry,
  getMyEnquiries,
  getAssignedEnquiries,
  getAllEnquiries,
  getEnquiryById,
  assignEnquiry,
  updateEnquiry,
  deleteEnquiry,
} from "../controllers/enquiry.controller";
import {
  authenticate,
  requireAdmin,
  requireAdminOrAgent,
} from "../middlewares/auth.middleware";
import { enquiryRateLimiter } from "../middlewares/security.middleware";

const router = Router();

// Public (or authenticated) enquiry / support submission
router.post("/", enquiryRateLimiter, createEnquiry);

// Customer self-service enquiries / support tickets
router.get("/my", authenticate, getMyEnquiries);

// Agent assigned enquiries
router.get("/assigned", requireAdminOrAgent, getAssignedEnquiries);

// Admin full enquiry management
router.get("/", requireAdmin, getAllEnquiries);
router.get("/:id", requireAdminOrAgent, getEnquiryById);
router.patch("/:id/assign", requireAdmin, assignEnquiry);
router.patch("/:id", requireAdminOrAgent, updateEnquiry);
router.delete("/:id", requireAdmin, deleteEnquiry);

export default router;
