import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
  CustomerBookingService,
  customerBookingService as defaultCustomerBookingService,
} from "../services/customerBooking.service";
import {
  createCustomerBookingSchema,
  updateCustomerBookingSchema,
  reviewCustomerBookingSchema,
  assignDepartureSchema,
  customerBookingIdParamSchema,
  customerBookingQuerySchema,
} from "../validators/customerBooking.validator";
import { AppError } from "../utils/helpers/app-error";

export class CustomerBookingController {
  constructor(
    private readonly customerBookingService: CustomerBookingService = defaultCustomerBookingService
  ) {}

  /**
   * GET /api/customer-bookings/available-departures
   * Public endpoint returning open scheduled departures for booking selection
   */
  getAvailableDepartures = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const rawPkgId = req.query.packageId;
      const packageId =
        rawPkgId !== undefined && rawPkgId !== "" ? Number(rawPkgId) : undefined;
      const result = await this.customerBookingService.getAvailableDepartures(
        packageId && !isNaN(packageId) && packageId > 0 ? packageId : undefined
      );

      res.status(200).json({
        success: true,
        matchedByPackage: result.matchedByPackage,
        data: result.departures,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PATCH /api/customer-bookings/:id/departure
   * Admin connects/reassigns a customer booking to a scheduled departure
   */
  assignDeparture = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const { departureId } = assignDepartureSchema.parse(req.body);
      const updated = await this.customerBookingService.assignDeparture(id, departureId);

      res.status(200).json({
        success: true,
        message: "Customer booking linked to scheduled departure successfully",
        data: updated,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/customer-bookings/my
   * Authenticated customer creates their own booking (userId taken from JWT)
   */
  createMyCustomerBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId) {
        throw new AppError("Authentication required to place a booking.", 401);
      }

      const validatedData = createCustomerBookingSchema.parse({
        ...req.body,
        userId: req.user.userId,
      });

      const created = await this.customerBookingService.createCustomerBooking(validatedData);

      res.status(201).json({
        success: true,
        message: "Booking submitted successfully!",
        data: created,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/customer-bookings/my
   * Authenticated customer lists their own bookings
   */
  getMyCustomerBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId) {
        throw new AppError("Authentication required.", 401);
      }

      const validatedQuery = customerBookingQuerySchema.parse({
        ...req.query,
        userId: req.user.userId,
      });

      const result = await this.customerBookingService.getAllCustomerBookings(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.customerBookings,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/customer-bookings/my/:id
   * Authenticated customer gets one of their own bookings (strict ownership check)
   */
  getMyCustomerBookingById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId) {
        throw new AppError("Authentication required.", 401);
      }
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const booking = await this.customerBookingService.getMyCustomerBookingById(
        id,
        req.user.userId
      );

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PATCH /api/customer-bookings/my/:id/cancel
   * Authenticated customer cancels their own booking and restores departure seats
   */
  cancelMyCustomerBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.userId) {
        throw new AppError("Authentication required.", 401);
      }
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const reason =
        typeof req.body?.cancellationReason === "string"
          ? req.body.cancellationReason
          : typeof req.body?.reason === "string"
            ? req.body.reason
            : undefined;
      const updated = await this.customerBookingService.cancelMyCustomerBooking(
        id,
        req.user.userId,
        reason
      );

      res.status(200).json({
        success: true,
        message: "Booking cancelled successfully and seats have been released.",
        data: updated,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * POST /api/customer-bookings
   */
  createCustomerBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validatedData = createCustomerBookingSchema.parse(req.body);
      const created = await this.customerBookingService.createCustomerBooking(validatedData);

      res.status(201).json({
        success: true,
        message: "Customer booking created successfully",
        data: created,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/customer-bookings
   */
  getAllCustomerBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const validatedQuery = customerBookingQuerySchema.parse(req.query);
      const result = await this.customerBookingService.getAllCustomerBookings(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.customerBookings,
        stats: result.stats,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/customer-bookings/:id
   */
  getCustomerBookingById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const booking = await this.customerBookingService.getCustomerBookingById(id);

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PUT /api/customer-bookings/:id
   */
  updateCustomerBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const validatedData = updateCustomerBookingSchema.parse(req.body);
      const updated = await this.customerBookingService.updateCustomerBooking(id, validatedData);

      res.status(200).json({
        success: true,
        message: "Customer booking updated successfully",
        data: updated,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PATCH /api/customer-bookings/:id/review
   */
  reviewCustomerBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const validatedData = reviewCustomerBookingSchema.parse(req.body);
      const updated = await this.customerBookingService.reviewCustomerBooking(id, validatedData);

      res.status(200).json({
        success: true,
        message: `Customer booking ${validatedData.action.toLowerCase()}ed successfully`,
        data: updated,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * DELETE /api/customer-bookings/:id
   */
  deleteCustomerBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { id } = customerBookingIdParamSchema.parse(req.params);
      const result = await this.customerBookingService.deleteCustomerBooking(id);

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
        message: error.issues[0]?.message || "Validation error",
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

export const customerBookingController = new CustomerBookingController();
export const getAvailableDepartures = customerBookingController.getAvailableDepartures;
export const assignDeparture = customerBookingController.assignDeparture;
export const createMyCustomerBooking = customerBookingController.createMyCustomerBooking;
export const getMyCustomerBookings = customerBookingController.getMyCustomerBookings;
export const getMyCustomerBookingById = customerBookingController.getMyCustomerBookingById;
export const cancelMyCustomerBooking = customerBookingController.cancelMyCustomerBooking;
export const createCustomerBooking = customerBookingController.createCustomerBooking;
export const getAllCustomerBookings = customerBookingController.getAllCustomerBookings;
export const getCustomerBookingById = customerBookingController.getCustomerBookingById;
export const updateCustomerBooking = customerBookingController.updateCustomerBooking;
export const reviewCustomerBooking = customerBookingController.reviewCustomerBooking;
export const deleteCustomerBooking = customerBookingController.deleteCustomerBooking;
export default customerBookingController;
