"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBooking = exports.updateBooking = exports.getBookingById = exports.getBookingsByPackageId = exports.getLastMinuteBookings = exports.getWeekendBookings = exports.getAllBookings = exports.createBooking = exports.bookingController = exports.BookingController = void 0;
const zod_1 = require("zod");
const booking_service_1 = require("../services/booking.service");
const booking_validator_1 = require("../validators/booking.validator");
const app_error_1 = require("../utils/helpers/app-error");
class BookingController {
    bookingService;
    constructor(bookingService = booking_service_1.bookingService) {
        this.bookingService = bookingService;
    }
    /**
     * POST /api/bookings
     * Admin selects a package (packageId) and creates a booking / trip
     */
    createBooking = async (req, res, next) => {
        try {
            const validatedData = booking_validator_1.createBookingSchema.parse(req.body);
            const booking = await this.bookingService.createBooking(validatedData);
            res.status(201).json({
                success: true,
                message: "Booking / scheduled trip created successfully",
                data: booking,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/bookings
     */
    getAllBookings = async (req, res, next) => {
        try {
            const validatedQuery = booking_validator_1.bookingQuerySchema.parse(req.query);
            const result = await this.bookingService.getAllBookings(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.bookings,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/bookings/weekend
     */
    getWeekendBookings = async (req, res, next) => {
        try {
            const validatedQuery = booking_validator_1.bookingQuerySchema.parse(req.query);
            const result = await this.bookingService.getWeekendBookings(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.bookings,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/bookings/last-minute
     */
    getLastMinuteBookings = async (req, res, next) => {
        try {
            const validatedQuery = booking_validator_1.bookingQuerySchema.parse(req.query);
            const result = await this.bookingService.getLastMinuteBookings(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.bookings,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/bookings/package/:packageId
     */
    getBookingsByPackageId = async (req, res, next) => {
        try {
            const packageId = Number(req.params.packageId);
            if (isNaN(packageId) || packageId <= 0) {
                throw new app_error_1.AppError("Invalid package ID", 400);
            }
            const validatedQuery = booking_validator_1.bookingQuerySchema.parse(req.query);
            const result = await this.bookingService.getBookingsByPackageId(packageId, validatedQuery);
            res.status(200).json({
                success: true,
                data: result.bookings,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/bookings/:id
     */
    getBookingById = async (req, res, next) => {
        try {
            const { id } = booking_validator_1.bookingIdParamSchema.parse(req.params);
            const booking = await this.bookingService.getBookingById(id);
            res.status(200).json({
                success: true,
                data: booking,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * PUT /api/bookings/:id
     */
    updateBooking = async (req, res, next) => {
        try {
            const { id } = booking_validator_1.bookingIdParamSchema.parse(req.params);
            const validatedData = booking_validator_1.updateBookingSchema.parse(req.body);
            const updated = await this.bookingService.updateBooking(id, validatedData);
            res.status(200).json({
                success: true,
                message: "Booking updated successfully",
                data: updated,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * DELETE /api/bookings/:id
     */
    deleteBooking = async (req, res, next) => {
        try {
            const { id } = booking_validator_1.bookingIdParamSchema.parse(req.params);
            const result = await this.bookingService.deleteBooking(id);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    handleError(error, res, next) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({
                success: false,
                message: "Validation error",
                errors: error.issues,
            });
            return;
        }
        if (error instanceof app_error_1.AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
            return;
        }
        next(error);
    }
}
exports.BookingController = BookingController;
exports.bookingController = new BookingController();
exports.createBooking = exports.bookingController.createBooking;
exports.getAllBookings = exports.bookingController.getAllBookings;
exports.getWeekendBookings = exports.bookingController.getWeekendBookings;
exports.getLastMinuteBookings = exports.bookingController.getLastMinuteBookings;
exports.getBookingsByPackageId = exports.bookingController.getBookingsByPackageId;
exports.getBookingById = exports.bookingController.getBookingById;
exports.updateBooking = exports.bookingController.updateBooking;
exports.deleteBooking = exports.bookingController.deleteBooking;
exports.default = exports.bookingController;
//# sourceMappingURL=booking.controller.js.map