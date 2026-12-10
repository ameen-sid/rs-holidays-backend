"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingQuerySchema = exports.bookingIdParamSchema = exports.updateBookingSchema = exports.createBookingSchema = void 0;
const zod_1 = require("zod");
exports.createBookingSchema = zod_1.z
    .object({
    packageId: zod_1.z.coerce.number().int().positive("Package ID is required"),
    departureTime: zod_1.z.coerce.date({ message: "Invalid departure date/time" }),
    departurePlace: zod_1.z.string().trim().min(1, "Departure place is required").max(255),
    arrivalTime: zod_1.z.coerce.date({ message: "Invalid arrival date/time" }),
    arrivalPlace: zod_1.z.string().trim().min(1, "Arrival place is required").max(255),
    captianName: zod_1.z.string().trim().min(1, "Captain name is required").max(150),
    vehicleNumber: zod_1.z.string().trim().min(1, "Vehicle number is required").max(50),
    vehicleName: zod_1.z.string().trim().min(1, "Vehicle name is required").max(100),
    totalSeats: zod_1.z.coerce.number().int().min(1, "Total seats must be at least 1"),
    bookedSeats: zod_1.z.coerce.number().int().min(0, "Booked seats cannot be negative").optional().default(0),
    isWeekendTrip: zod_1.z.coerce.boolean().optional().default(false),
    isLastMinute: zod_1.z.coerce.boolean().optional().default(false),
    status: zod_1.z.enum(["OPEN", "FAST_FILLING", "FULL", "COMPLETED", "CANCELLED"]).optional().default("OPEN"),
    tripPrice: zod_1.z.coerce.number().int().min(0).optional().nullable(),
})
    .refine((data) => data.bookedSeats <= data.totalSeats, {
    message: "Booked seats cannot exceed total seats",
    path: ["bookedSeats"],
})
    .refine((data) => data.arrivalTime > data.departureTime, {
    message: "Arrival time must be after departure time",
    path: ["arrivalTime"],
});
exports.updateBookingSchema = zod_1.z
    .object({
    packageId: zod_1.z.coerce.number().int().positive().optional(),
    departureTime: zod_1.z.coerce.date().optional(),
    departurePlace: zod_1.z.string().trim().min(1).max(255).optional(),
    arrivalTime: zod_1.z.coerce.date().optional(),
    arrivalPlace: zod_1.z.string().trim().min(1).max(255).optional(),
    captianName: zod_1.z.string().trim().min(1).max(150).optional(),
    vehicleNumber: zod_1.z.string().trim().min(1).max(50).optional(),
    vehicleName: zod_1.z.string().trim().min(1).max(100).optional(),
    totalSeats: zod_1.z.coerce.number().int().min(1).optional(),
    bookedSeats: zod_1.z.coerce.number().int().min(0).optional(),
    isWeekendTrip: zod_1.z.coerce.boolean().optional(),
    isLastMinute: zod_1.z.coerce.boolean().optional(),
    status: zod_1.z.enum(["OPEN", "FAST_FILLING", "FULL", "COMPLETED", "CANCELLED"]).optional(),
    tripPrice: zod_1.z.coerce.number().int().min(0).optional().nullable(),
});
exports.bookingIdParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive("Invalid booking ID"),
});
exports.bookingQuerySchema = zod_1.z.object({
    packageId: zod_1.z.coerce.number().int().positive().optional(),
    isWeekendTrip: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    isLastMinute: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    status: zod_1.z.string().trim().optional(),
    search: zod_1.z.string().trim().optional(),
    fromDate: zod_1.z.coerce.date().optional(),
    toDate: zod_1.z.coerce.date().optional(),
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(20),
});
//# sourceMappingURL=booking.validator.js.map