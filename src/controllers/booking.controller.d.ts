import { Request, Response, NextFunction } from "express";
import { BookingService } from "../services/booking.service";
export declare class BookingController {
    private readonly bookingService;
    constructor(bookingService?: BookingService);
    /**
     * POST /api/bookings
     * Admin selects a package (packageId) and creates a booking / trip
     */
    createBooking: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/bookings
     */
    getAllBookings: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/bookings/weekend
     */
    getWeekendBookings: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/bookings/last-minute
     */
    getLastMinuteBookings: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/bookings/package/:packageId
     */
    getBookingsByPackageId: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/bookings/:id
     */
    getBookingById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * PUT /api/bookings/:id
     */
    updateBooking: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * DELETE /api/bookings/:id
     */
    deleteBooking: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private handleError;
}
export declare const bookingController: BookingController;
export declare const createBooking: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getAllBookings: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getWeekendBookings: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getLastMinuteBookings: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getBookingsByPackageId: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getBookingById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const updateBooking: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteBooking: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export default bookingController;
//# sourceMappingURL=booking.controller.d.ts.map