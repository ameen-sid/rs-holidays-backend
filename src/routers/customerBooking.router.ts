import { Router } from "express";
import {
  getAvailableDepartures,
  assignDeparture,
  createMyCustomerBooking,
  getMyCustomerBookings,
  createCustomerBooking,
  getAllCustomerBookings,
  getCustomerBookingById,
  updateCustomerBooking,
  reviewCustomerBooking,
  deleteCustomerBooking,
} from "../controllers/customerBooking.controller";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();

// Public: Open scheduled departures available for booking checkout
router.get("/available-departures", getAvailableDepartures);

// Authenticated customer self-service routes (MUST come before /:id)
router.get("/my", authenticate, getMyCustomerBookings);
router.post("/my", authenticate, createMyCustomerBooking);

// Admin / Agent customer booking management & review routes
router.get("/", requireAdmin, getAllCustomerBookings);
router.get("/:id", requireAdmin, getCustomerBookingById);
router.post("/", requireAdmin, createCustomerBooking);
router.put("/:id", requireAdmin, updateCustomerBooking);
router.patch("/:id/review", requireAdmin, reviewCustomerBooking);
router.patch("/:id/departure", requireAdmin, assignDeparture);
router.delete("/:id", requireAdmin, deleteCustomerBooking);

export default router;
