"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingService = exports.BookingService = void 0;
const prisma_1 = require("../database/prisma");
const app_error_1 = require("../utils/helpers/app-error");
class BookingService {
    prisma;
    constructor(prisma = prisma_1.prisma) {
        this.prisma = prisma;
    }
    /**
     * Create a new booking / scheduled trip for an existing package
     */
    async createBooking(data) {
        // 1. Verify the package exists and is active
        const pkg = await this.prisma.allPackages.findUnique({
            where: { id: data.packageId },
        });
        if (!pkg) {
            throw new app_error_1.AppError("Package not found. Please select a valid package.", 404);
        }
        if (!pkg.isActive) {
            throw new app_error_1.AppError("Cannot create a booking for an inactive package.", 400);
        }
        // 2. Create the booking
        const booking = await this.prisma.booking.create({
            data: {
                packageId: data.packageId,
                departureTime: data.departureTime,
                departurePlace: data.departurePlace,
                arrivalTime: data.arrivalTime,
                arrivalPlace: data.arrivalPlace,
                captianName: data.captianName,
                vehicleNumber: data.vehicleNumber,
                vehicleName: data.vehicleName,
                totalSeats: data.totalSeats,
                bookedSeats: data.bookedSeats,
                isWeekendTrip: data.isWeekendTrip,
                isLastMinute: data.isLastMinute,
                status: data.status,
                tripPrice: data.tripPrice !== undefined ? data.tripPrice : pkg.prices,
            },
            include: {
                package: true,
            },
        });
        return {
            ...booking,
            availableSeats: Math.max(0, booking.totalSeats - booking.bookedSeats),
        };
    }
    /**
     * Get all bookings with filtering and pagination
     */
    async getAllBookings(query) {
        const page = query?.page && query.page > 0 ? query.page : 1;
        const limit = query?.limit && query.limit > 0 ? query.limit : 20;
        const skip = (page - 1) * limit;
        const where = {};
        if (query?.packageId) {
            where.packageId = query.packageId;
        }
        if (query?.isWeekendTrip !== undefined) {
            where.isWeekendTrip = Boolean(query.isWeekendTrip);
        }
        if (query?.isLastMinute !== undefined) {
            where.isLastMinute = Boolean(query.isLastMinute);
        }
        if (query?.status) {
            where.status = query.status.toUpperCase();
        }
        if (query?.fromDate || query?.toDate) {
            where.departureTime = {};
            if (query.fromDate)
                where.departureTime.gte = query.fromDate;
            if (query.toDate)
                where.departureTime.lte = query.toDate;
        }
        if (query?.search && query.search.trim().length > 0) {
            const search = query.search.trim();
            where.OR = [
                { captianName: { contains: search } },
                { vehicleName: { contains: search } },
                { vehicleNumber: { contains: search } },
                { departurePlace: { contains: search } },
                { arrivalPlace: { contains: search } },
                { package: { packageName: { contains: search } } },
            ];
        }
        const [bookings, total] = await Promise.all([
            this.prisma.booking.findMany({
                where,
                skip,
                take: limit,
                orderBy: { departureTime: "asc" },
                include: {
                    package: true,
                },
            }),
            this.prisma.booking.count({ where }),
        ]);
        const enrichedBookings = bookings.map((b) => ({
            ...b,
            availableSeats: Math.max(0, b.totalSeats - b.bookedSeats),
        }));
        return {
            bookings: enrichedBookings,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1,
            },
        };
    }
    /**
     * Get single booking by ID
     */
    async getBookingById(id) {
        const booking = await this.prisma.booking.findUnique({
            where: { id },
            include: {
                package: true,
            },
        });
        if (!booking) {
            throw new app_error_1.AppError("Booking not found", 404);
        }
        return {
            ...booking,
            availableSeats: Math.max(0, booking.totalSeats - booking.bookedSeats),
        };
    }
    /**
     * Update an existing booking
     */
    async updateBooking(id, data) {
        const existing = await this.prisma.booking.findUnique({
            where: { id },
        });
        if (!existing) {
            throw new app_error_1.AppError("Booking not found", 404);
        }
        if (data.packageId !== undefined && data.packageId !== existing.packageId) {
            const pkg = await this.prisma.allPackages.findUnique({
                where: { id: data.packageId },
            });
            if (!pkg) {
                throw new app_error_1.AppError("Package not found. Please select a valid package.", 404);
            }
        }
        const total = data.totalSeats !== undefined ? data.totalSeats : existing.totalSeats;
        const booked = data.bookedSeats !== undefined ? data.bookedSeats : existing.bookedSeats;
        if (booked > total) {
            throw new app_error_1.AppError("Booked seats cannot exceed total seats", 400);
        }
        const updateData = {};
        for (const [key, value] of Object.entries(data)) {
            if (value !== undefined) {
                updateData[key] = value;
            }
        }
        // Auto-update status to FULL if booked reaches total
        if (booked >= total && !data.status) {
            updateData.status = "FULL";
        }
        const updated = await this.prisma.booking.update({
            where: { id },
            data: updateData,
            include: {
                package: true,
            },
        });
        return {
            ...updated,
            availableSeats: Math.max(0, updated.totalSeats - updated.bookedSeats),
        };
    }
    /**
     * Delete a booking by ID
     */
    async deleteBooking(id) {
        const existing = await this.prisma.booking.findUnique({
            where: { id },
        });
        if (!existing) {
            throw new app_error_1.AppError("Booking not found", 404);
        }
        await this.prisma.booking.delete({
            where: { id },
        });
        return { message: "Booking deleted successfully" };
    }
    /** Filter helper methods */
    async getWeekendBookings(query) {
        return this.getAllBookings({ ...query, isWeekendTrip: true });
    }
    async getLastMinuteBookings(query) {
        return this.getAllBookings({ ...query, isLastMinute: true });
    }
    async getBookingsByPackageId(packageId, query) {
        return this.getAllBookings({ ...query, packageId });
    }
}
exports.BookingService = BookingService;
exports.bookingService = new BookingService();
//# sourceMappingURL=booking.service.js.map