import { PrismaClient, Prisma } from "@prisma/client";
import { prisma as defaultPrisma } from "../database/prisma";
import { AppError } from "../utils/helpers/app-error";
import {
  CreateBookingInput,
  UpdateBookingInput,
  BookingQuery,
} from "../validators/booking.validator";

export class BookingService {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  /**
   * Create a new booking / scheduled trip for an existing package
   */
  async createBooking(data: CreateBookingInput) {
    // 1. Verify the package exists and is active
    const pkg = await this.prisma.allPackages.findUnique({
      where: { id: data.packageId },
    });

    if (!pkg) {
      throw new AppError("Package not found. Please select a valid package.", 404);
    }

    if (!pkg.isActive) {
      throw new AppError("Cannot create a booking for an inactive package.", 400);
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
        bookedSeats: 0, // Always derived from actual CustomerBooking records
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
  async getAllBookings(query?: BookingQuery) {
    const page = query?.page && query.page > 0 ? query.page : 1;
    const limit = query?.limit && query.limit > 0 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.BookingWhereInput = {};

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
      if (query.fromDate) where.departureTime.gte = query.fromDate;
      if (query.toDate) where.departureTime.lte = query.toDate;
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
          customerBookings: {
            where: { status: { not: "CANCELLED" } },
            select: { totalTravelers: true },
          },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    const enrichedBookings = bookings.map(({ customerBookings, ...b }) => {
      const derivedBookedSeats = customerBookings.reduce(
        (sum, cb) => sum + (cb.totalTravelers || 0),
        0
      );
      return {
        ...b,
        bookedSeats: derivedBookedSeats,
        availableSeats: Math.max(0, b.totalSeats - derivedBookedSeats),
      };
    });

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
  async getBookingById(id: number) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        package: true,
        customerBookings: {
          where: { status: { not: "CANCELLED" } },
          select: { totalTravelers: true },
        },
      },
    });

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    const { customerBookings, ...bookingData } = booking;
    const derivedBookedSeats = customerBookings.reduce(
      (sum, cb) => sum + (cb.totalTravelers || 0),
      0
    );

    return {
      ...bookingData,
      bookedSeats: derivedBookedSeats,
      availableSeats: Math.max(0, bookingData.totalSeats - derivedBookedSeats),
    };
  }

  /**
   * Update an existing booking
   */
  async updateBooking(id: number, data: UpdateBookingInput) {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError("Booking not found", 404);
    }

    if (data.packageId !== undefined && data.packageId !== existing.packageId) {
      const pkg = await this.prisma.allPackages.findUnique({
        where: { id: data.packageId },
      });
      if (!pkg) {
        throw new AppError("Package not found. Please select a valid package.", 404);
      }
    }

    // Derive actual booked seats from non-cancelled customer bookings (never trust manual edits)
    const activeBookingAgg = await this.prisma.customerBooking.aggregate({
      where: {
        departureId: id,
        status: { not: "CANCELLED" },
      },
      _sum: { totalTravelers: true },
    });
    const derivedBooked = activeBookingAgg._sum.totalTravelers ?? 0;
    const total = data.totalSeats !== undefined ? data.totalSeats : existing.totalSeats;

    if (derivedBooked > total && data.status !== "CANCELLED") {
      throw new AppError(
        `Total seats (${total}) cannot be less than already booked seats (${derivedBooked}).`,
        400
      );
    }

    const updateData: Prisma.BookingUpdateInput = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && key !== "bookedSeats") {
        (updateData as Record<string, unknown>)[key] = value;
      }
    }

    const isCancellingDeparture =
      data.status === "CANCELLED" && existing.status !== "CANCELLED";

    if (isCancellingDeparture) {
      const updated = await this.prisma.$transaction(async (tx) => {
        await tx.customerBooking.updateMany({
          where: {
            departureId: id,
            status: { in: ["PENDING", "CONFIRMED"] },
          },
          data: {
            status: "CANCELLED",
            cancelledAt: new Date(),
            cancellationReason: "Scheduled departure cancelled by administrator",
          },
        });

        return tx.booking.update({
          where: { id },
          data: {
            ...updateData,
            status: "CANCELLED",
            bookedSeats: 0,
          },
          include: { package: true },
        });
      });

      return {
        ...updated,
        availableSeats: 0,
      };
    }

    // Auto-update status to FULL if booked reaches total
    if (derivedBooked >= total && !data.status) {
      updateData.status = "FULL";
    } else if (derivedBooked < total && existing.status === "FULL" && !data.status) {
      updateData.status = "OPEN";
    }
    updateData.bookedSeats = derivedBooked;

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
   * Get Departure Passenger Manifest & Linked Customer Bookings
   */
  async getDepartureManifest(id: number) {
    const departure = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        package: {
          select: {
            id: true,
            packageName: true,
            state: true,
            fromPlace: true,
            toPlace: true,
            prices: true,
          },
        },
        customerBookings: {
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { id: true, name: true, email: true, mobile: true },
            },
            passengers: {
              orderBy: [{ isPrimary: "desc" }, { id: "asc" }],
            },
          },
        },
      },
    });

    if (!departure) {
      throw new AppError("Scheduled departure not found.", 404);
    }

    const activeBookings = departure.customerBookings.filter(
      (cb) => cb.status !== "CANCELLED"
    );
    const derivedBookedSeats = activeBookings.reduce(
      (sum, cb) => sum + (cb.totalTravelers || 0),
      0
    );

    const passengers = departure.customerBookings.flatMap((cb) =>
      cb.passengers.map((p) => ({
        ...p,
        bookingId: cb.id,
        bookingReference: cb.bookingReference,
        bookingStatus: cb.status,
        paymentStatus: cb.paymentStatus,
        customerName: cb.user?.name || "",
        customerEmail: cb.user?.email || "",
      }))
    );

    return {
      departure: {
        ...departure,
        bookedSeats: derivedBookedSeats,
        availableSeats: Math.max(0, departure.totalSeats - derivedBookedSeats),
      },
      customerBookings: departure.customerBookings,
      passengers,
      summary: {
        totalBookings: departure.customerBookings.length,
        activeBookings: activeBookings.length,
        cancelledBookings: departure.customerBookings.length - activeBookings.length,
        totalSeats: departure.totalSeats,
        bookedSeats: derivedBookedSeats,
        availableSeats: Math.max(0, departure.totalSeats - derivedBookedSeats),
        totalPassengers: passengers.length,
      },
    };
  }

  /**
   * Delete a booking by ID
   */
  async deleteBooking(id: number) {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError("Booking not found", 404);
    }

    await this.prisma.booking.delete({
      where: { id },
    });

    return { message: "Booking deleted successfully" };
  }

  /** Filter helper methods */
  async getWeekendBookings(query?: BookingQuery) {
    return this.getAllBookings({ ...query, isWeekendTrip: true });
  }

  async getLastMinuteBookings(query?: BookingQuery) {
    return this.getAllBookings({ ...query, isLastMinute: true });
  }

  async getBookingsByPackageId(packageId: number, query?: BookingQuery) {
    return this.getAllBookings({ ...query, packageId });
  }
}

export const bookingService = new BookingService();

