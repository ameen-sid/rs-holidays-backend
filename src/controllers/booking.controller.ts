import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { BookingService, bookingService as defaultBookingService } from "../services/booking.service";
import {
  createBookingSchema,
  updateBookingSchema,
  bookingIdParamSchema,
  bookingQuerySchema,
} from "../validators/booking.validator";
import { AppError } from "../utils/helpers/app-error";

export class BookingController {
  constructor(private readonly bookingService: BookingService = defaultBookingService) {}

  /**
   * POST /api/bookings
   * Admin selects a package (packageId) and creates a booking / trip
   */
  createBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = createBookingSchema.parse(req.body);
      const booking = await this.bookingService.createBooking(validatedData);

      res.status(201).json({
        success: true,
        message: "Booking / scheduled trip created successfully",
        data: booking,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/bookings
   */
  getAllBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = bookingQuerySchema.parse(req.query);
      const result = await this.bookingService.getAllBookings(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/bookings/weekend
   */
  getWeekendBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = bookingQuerySchema.parse(req.query);
      const result = await this.bookingService.getWeekendBookings(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/bookings/last-minute
   */
  getLastMinuteBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = bookingQuerySchema.parse(req.query);
      const result = await this.bookingService.getLastMinuteBookings(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/bookings/package/:packageId
   */
  getBookingsByPackageId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const packageId = Number(req.params.packageId);
      if (isNaN(packageId) || packageId <= 0) {
        throw new AppError("Invalid package ID", 400);
      }
      const validatedQuery = bookingQuerySchema.parse(req.query);
      const result = await this.bookingService.getBookingsByPackageId(packageId, validatedQuery);

      res.status(200).json({
        success: true,
        data: result.bookings,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/bookings/:id
   */
  getBookingById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = bookingIdParamSchema.parse(req.params);
      const booking = await this.bookingService.getBookingById(id);

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/bookings/:id/manifest
   * Admin: Passenger manifest & linked customer bookings for a departure
   */
  getDepartureManifest = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = bookingIdParamSchema.parse(req.params);
      const manifest = await this.bookingService.getDepartureManifest(id);

      res.status(200).json({
        success: true,
        data: manifest,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PUT /api/bookings/:id
   */
  updateBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = bookingIdParamSchema.parse(req.params);
      const validatedData = updateBookingSchema.parse(req.body);
      const updated = await this.bookingService.updateBooking(id, validatedData);

      res.status(200).json({
        success: true,
        message: "Booking updated successfully",
        data: updated,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * DELETE /api/bookings/:id
   */
  deleteBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = bookingIdParamSchema.parse(req.params);
      const result = await this.bookingService.deleteBooking(id);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  private handleError(error: any, res: Response, next: NextFunction): void {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.issues,
      });
      return;
    }

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export const bookingController = new BookingController();
export const createBooking = bookingController.createBooking;
export const getAllBookings = bookingController.getAllBookings;
export const getWeekendBookings = bookingController.getWeekendBookings;
export const getLastMinuteBookings = bookingController.getLastMinuteBookings;
export const getBookingsByPackageId = bookingController.getBookingsByPackageId;
export const getBookingById = bookingController.getBookingById;
export const getDepartureManifest = bookingController.getDepartureManifest;
export const updateBooking = bookingController.updateBooking;
export const deleteBooking = bookingController.deleteBooking;
export default bookingController;

