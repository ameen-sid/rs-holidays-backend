import { Router } from "express";
import {
  createCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
} from "../controllers/coupon.controller";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();

// Authenticated users: validate a coupon code during checkout (MUST come before /:id)
router.post("/validate", authenticate, validateCoupon);

// Protected: Admin / Agent coupon management CRUD
router.get("/", requireAdmin, getAllCoupons);
router.get("/:id", requireAdmin, getCouponById);
router.post("/", requireAdmin, createCoupon);
router.put("/:id", requireAdmin, updateCoupon);
router.delete("/:id", requireAdmin, deleteCoupon);

export default router;
