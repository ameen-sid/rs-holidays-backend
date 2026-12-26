import { Router } from "express";
import {
  createBooking,
  getAllBookings,
  getWeekendBookings,
  getLastMinuteBookings,
  getBookingsByPackageId,
  getBookingById,
  getDepartureManifest,
  updateBooking,
  deleteBooking,
} from "../controllers/booking.controller";
import { requireAdmin } from "../middlewares/auth.middleware";

const router = Router();

// Public: Query bookings & scheduled trips
router.get("/", getAllBookings);

// Sub-filter endpoints (MUST come before /:id)
router.get("/weekend", getWeekendBookings);
router.get("/last-minute", getLastMinuteBookings);
router.get("/package/:packageId", getBookingsByPackageId);

router.get("/:id/manifest", requireAdmin, getDepartureManifest);
router.get("/:id", getBookingById);

// Protected: Admin / Agent CRUD operations
router.post("/", requireAdmin, createBooking);
router.put("/:id", requireAdmin, updateBooking);
router.delete("/:id", requireAdmin, deleteBooking);

export default router;
