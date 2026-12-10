"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const booking_controller_1 = require("../controllers/booking.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Public: Query bookings & scheduled trips
router.get("/", booking_controller_1.getAllBookings);
// Sub-filter endpoints (MUST come before /:id)
router.get("/weekend", booking_controller_1.getWeekendBookings);
router.get("/last-minute", booking_controller_1.getLastMinuteBookings);
router.get("/package/:packageId", booking_controller_1.getBookingsByPackageId);
router.get("/:id", booking_controller_1.getBookingById);
// Protected: Admin / Agent CRUD operations
router.post("/", auth_middleware_1.requireAdmin, booking_controller_1.createBooking);
router.put("/:id", auth_middleware_1.requireAdmin, booking_controller_1.updateBooking);
router.delete("/:id", auth_middleware_1.requireAdmin, booking_controller_1.deleteBooking);
exports.default = router;
//# sourceMappingURL=booking.router.js.map