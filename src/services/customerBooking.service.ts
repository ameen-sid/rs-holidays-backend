import crypto from "crypto";
import { PrismaClient, Prisma } from "@prisma/client";
import { prisma as defaultPrisma } from "../database/prisma";
import { AppError } from "../utils/helpers/app-error";
import {
  CreateCustomerBookingInput,
  UpdateCustomerBookingInput,
  ReviewCustomerBookingInput,
  CustomerBookingQueryInput,
  customerBookingPricingSchema,
} from "../validators/customerBooking.validator";
import { CustomerBookingStatus } from "../utils/types/customer-booking.types";
import { discountService } from "./coupon.service";

const customerBookingInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      role: true,
    },
  },
  package: {
    select: {
      id: true,
      packageName: true,
      state: true,
      country: true,
      fromPlace: true,
      toPlace: true,
      totalDays: true,
      totalNights: true,
      prices: true,
    },
  },
  departure: {
    select: {
      id: true,
      departureTime: true,
      departurePlace: true,
      arrivalTime: true,
      arrivalPlace: true,
      totalSeats: true,
      bookedSeats: true,
      tripPrice: true,
      status: true,
      vehicleName: true,
      vehicleNumber: true,
      captianName: true,
    },
  },
  passengers: {
    orderBy: [{ isPrimary: "desc" as const }, { id: "asc" as const }],
  },
};

function generateBookingReference(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RSH-${y}${m}${d}-${suffix}`;
}

export class CustomerBookingService {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  /**
   * List open scheduled departures available for customer booking.
   * If packageId is supplied and has matching departures, returns those;
   * otherwise falls back to all open departures with available seats so the
   * customer can always select from existing scheduled departures.
   */
  async getAvailableDepartures(packageId?: number) {
    const baseWhere: Prisma.BookingWhereInput = {
      status: { notIn: ["CANCELLED", "COMPLETED", "FULL"] },
    };

    const includePkg = {
      package: {
        select: {
          id: true,
          packageName: true,
          state: true,
          country: true,
          fromPlace: true,
          toPlace: true,
          totalDays: true,
          totalNights: true,
          prices: true,
        },
      },
    };

    let matchedByPackage = false;
    let rows = packageId
      ? await this.prisma.booking.findMany({
          where: { ...baseWhere, packageId },
          orderBy: { departureTime: "asc" },
          include: includePkg,
        })
      : [];

    rows = rows.filter((d) => d.totalSeats - d.bookedSeats > 0);
    if (rows.length > 0) {
      matchedByPackage = true;
    } else {
      const allOpen = await this.prisma.booking.findMany({
        where: baseWhere,
        orderBy: { departureTime: "asc" },
        include: includePkg,
      });
      rows = allOpen.filter((d) => d.totalSeats - d.bookedSeats > 0);
    }

    return {
      matchedByPackage,
      departures: rows.map((d) => ({
        ...d,
        availableSeats: Math.max(0, d.totalSeats - d.bookedSeats),
      })),
    };
  }

  /**
   * Connect or reassign an existing CustomerBooking to a scheduled departure (Booking).
   * Atomically updates seat counts on both old and new departures and recalculates pricing.
   */
  async assignDeparture(bookingId: number, newDepartureId: number) {
    const [existing, targetDeparture] = await Promise.all([
      this.prisma.customerBooking.findUnique({
        where: { id: bookingId },
        include: { departure: true },
      }),
      this.prisma.booking.findUnique({
        where: { id: newDepartureId },
        include: { package: true },
      }),
    ]);

    if (!existing) {
      throw new AppError("Customer booking not found.", 404);
    }
    if (!targetDeparture) {
      throw new AppError("Target scheduled departure not found.", 404);
    }
    if (targetDeparture.status === "CANCELLED" || targetDeparture.status === "COMPLETED") {
      throw new AppError(
        `Cannot assign booking to a departure with status ${targetDeparture.status}.`,
        400
      );
    }
    if (existing.departureId === targetDeparture.id) {
      return this.getCustomerBookingById(bookingId);
    }

    const isActiveBooking = existing.status !== CustomerBookingStatus.Cancelled;
    if (isActiveBooking) {
      const availableOnTarget = Math.max(
        0,
        targetDeparture.totalSeats - targetDeparture.bookedSeats
      );
      if (existing.totalTravelers > availableOnTarget) {
        throw new AppError(
          `Only ${availableOnTarget} seat(s) available on the target departure, but booking requires ${existing.totalTravelers}.`,
          400
        );
      }
    }

    const unitPrice = Number(targetDeparture.tripPrice ?? targetDeparture.package.prices ?? 0);
    const subtotal = Math.max(0, unitPrice * existing.totalTravelers);
    const discountAmount = Math.min(subtotal, Number(existing.discountAmount || 0));
    const taxAmount = Number(existing.taxAmount || 0);
    const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount);

    const validatedPricing = customerBookingPricingSchema.parse({
      subtotal,
      discountAmount,
      taxAmount,
      totalAmount,
      currency: existing.currency,
    });

    return this.prisma.$transaction(async (tx) => {
      if (isActiveBooking) {
        // Release seats on old departure
        const oldBooked = Math.max(0, existing.departure.bookedSeats - existing.totalTravelers);
        await tx.booking.update({
          where: { id: existing.departureId },
          data: {
            bookedSeats: oldBooked,
            status:
              existing.departure.status === "FULL" && oldBooked < existing.departure.totalSeats
                ? "OPEN"
                : existing.departure.status,
          },
        });

        // Reserve seats on new departure
        const newBooked = targetDeparture.bookedSeats + existing.totalTravelers;
        await tx.booking.update({
          where: { id: targetDeparture.id },
          data: {
            bookedSeats: newBooked,
            status:
              newBooked >= targetDeparture.totalSeats ? "FULL" : targetDeparture.status,
          },
        });
      }

      return tx.customerBooking.update({
        where: { id: bookingId },
        data: {
          departureId: targetDeparture.id,
          packageId: targetDeparture.packageId,
          subtotal: new Prisma.Decimal(validatedPricing.subtotal.toFixed(2)),
          discountAmount: new Prisma.Decimal(validatedPricing.discountAmount.toFixed(2)),
          taxAmount: new Prisma.Decimal(validatedPricing.taxAmount.toFixed(2)),
          totalAmount: new Prisma.Decimal(validatedPricing.totalAmount.toFixed(2)),
        },
        include: customerBookingInclude,
      });
    });
  }

  /**
   * Create a new customer booking with passengers.
   * Pricing is always calculated authoritatively on the server.
   */
  async createCustomerBooking(data: CreateCustomerBookingInput) {
    const [user, pkg, departure] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: data.userId } }),
      this.prisma.allPackages.findUnique({ where: { id: data.packageId } }),
      this.prisma.booking.findUnique({ where: { id: data.departureId } }),
    ]);

    if (!user) {
      throw new AppError("Selected customer user not found.", 404);
    }
    if (!pkg) {
      throw new AppError("Selected package not found.", 404);
    }
    if (!pkg.isActive) {
      throw new AppError("This package is currently inactive and cannot be booked.", 400);
    }
    if (!departure) {
      throw new AppError("Selected scheduled departure not found.", 404);
    }
    if (departure.packageId !== pkg.id) {
      throw new AppError("Selected departure does not belong to the chosen package.", 400);
    }
    if (departure.status === "CANCELLED" || departure.status === "COMPLETED") {
      throw new AppError(`Cannot book a departure with status ${departure.status}.`, 400);
    }
    if (new Date(departure.departureTime).getTime() < Date.now()) {
      throw new AppError("Cannot book a scheduled departure that has already departed.", 400);
    }

    const availableSeats = Math.max(0, departure.totalSeats - departure.bookedSeats);
    if (data.totalTravelers > availableSeats) {
      throw new AppError(
        `Only ${availableSeats} seat(s) remaining on this departure, but ${data.totalTravelers} traveler(s) requested.`,
        400
      );
    }

    // Authoritative server-side pricing calculation
    const unitPrice = Number(departure.tripPrice ?? pkg.prices ?? 0);
    const subtotal = Math.max(0, unitPrice * data.totalTravelers);
    let discountAmount = 0;
    let appliedCouponId: number | null = null;
    let normalizedCouponCode: string | null = null;

    if (data.couponCode && data.couponCode.trim().length > 0) {
      const couponResult = await discountService.validateCoupon({
        couponCode: data.couponCode.trim().toUpperCase(),
        bookingAmount: subtotal,
        packageId: pkg.id,
      });
      discountAmount = couponResult.discountAmount;
      appliedCouponId = couponResult.coupon.id;
      normalizedCouponCode = couponResult.coupon.couponCode;
    }

    const taxAmount = 0;
    const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount);

    const validatedPricing = customerBookingPricingSchema.parse({
      subtotal,
      discountAmount,
      taxAmount,
      totalAmount,
      currency: data.currency || "INR",
    });

    const bookingReference = generateBookingReference();

    const created = await this.prisma.$transaction(async (tx) => {
      // Atomic conditional seat reservation — prevents overbooking under concurrent requests
      const updatedRows = await tx.$executeRaw`
        UPDATE Bookings
        SET bookedSeats = bookedSeats + ${data.totalTravelers},
            status = CASE WHEN bookedSeats + ${data.totalTravelers} >= totalSeats THEN 'FULL' ELSE status END,
            updatedAt = GETDATE()
        WHERE id = ${departure.id}
          AND status NOT IN ('CANCELLED', 'COMPLETED', 'FULL')
          AND (totalSeats - bookedSeats) >= ${data.totalTravelers}
      `;

      if (updatedRows === 0) {
        throw new AppError(
          "Not enough seats remaining on this departure. Please choose another departure or fewer travelers.",
          409
        );
      }

      if (appliedCouponId !== null) {
        const couponUpdated = await tx.$executeRaw`
          UPDATE DiscountCoupon
          SET usageLimit = usageLimit + 1,
              updatedAt = GETDATE()
          WHERE id = ${appliedCouponId}
            AND isActive = 1
            AND (redemptionLimit = 0 OR usageLimit < redemptionLimit)
        `;
        if (couponUpdated === 0) {
          throw new AppError("This coupon has reached its redemption limit or is no longer active.", 409);
        }
      }

      return tx.customerBooking.create({
        data: {
          bookingReference,
          userId: data.userId,
          packageId: data.packageId,
          departureId: data.departureId,
          totalTravelers: data.totalTravelers,
          subtotal: new Prisma.Decimal(validatedPricing.subtotal.toFixed(2)),
          discountAmount: new Prisma.Decimal(validatedPricing.discountAmount.toFixed(2)),
          taxAmount: new Prisma.Decimal(validatedPricing.taxAmount.toFixed(2)),
          totalAmount: new Prisma.Decimal(validatedPricing.totalAmount.toFixed(2)),
          currency: validatedPricing.currency,
          status: CustomerBookingStatus.Pending,
          paymentStatus: "UNPAID",
          specialRequest: data.specialRequest ?? null,
          couponCode: normalizedCouponCode,
          passengers: {
            create: data.passengers.map((p) => ({
              firstName: p.firstName,
              lastName: p.lastName,
              age: p.age ?? null,
              gender: p.gender ?? null,
              email: p.email ?? null,
              phone: p.phone ?? null,
              passportNumber: p.passportNumber ?? null,
              isPrimary: Boolean(p.isPrimary),
            })),
          },
        },
        include: customerBookingInclude,
      });
    });

    return created;
  }

  /**
   * List customer bookings with filters, search, pagination, and summary stats.
   */
  async getAllCustomerBookings(query?: Partial<CustomerBookingQueryInput>) {
    const page = query?.page && query.page > 0 ? query.page : 1;
    const limit = query?.limit && query.limit > 0 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerBookingWhereInput = {};

    if (query?.userId) where.userId = query.userId;
    if (query?.packageId) where.packageId = query.packageId;
    if (query?.departureId) where.departureId = query.departureId;
    if (query?.status) where.status = query.status;
    if (query?.paymentStatus) where.paymentStatus = query.paymentStatus;
    if (query?.bookingReference) {
      where.bookingReference = { contains: query.bookingReference };
    }

    if (query?.fromDate || query?.toDate) {
      where.bookingDate = {};
      if (query.fromDate) where.bookingDate.gte = query.fromDate;
      if (query.toDate) where.bookingDate.lte = query.toDate;
    }

    if (query?.search && query.search.trim().length > 0) {
      const search = query.search.trim();
      where.OR = [
        { bookingReference: { contains: search } },
        { user: { name: { contains: search } } },
        { user: { email: { contains: search } } },
        { package: { packageName: { contains: search } } },
        { passengers: { some: { firstName: { contains: search } } } },
        { passengers: { some: { lastName: { contains: search } } } },
      ];
    }

    const [customerBookings, total, allForStats] = await Promise.all([
      this.prisma.customerBooking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { bookingDate: "desc" },
        include: customerBookingInclude,
      }),
      this.prisma.customerBooking.count({ where }),
      this.prisma.customerBooking.findMany({
        select: {
          status: true,
          totalTravelers: true,
          totalAmount: true,
        },
      }),
    ]);

    const stats = allForStats.reduce(
      (acc, item) => {
        acc.total += 1;
        acc.totalTravelers += item.totalTravelers;
        const status = (item.status || "").toUpperCase();
        if (status === "PENDING") acc.pending += 1;
        else if (status === "CONFIRMED") {
          acc.confirmed += 1;
          acc.confirmedRevenue += Number(item.totalAmount || 0);
        } else if (status === "COMPLETED") {
          acc.completed += 1;
          acc.confirmedRevenue += Number(item.totalAmount || 0);
        } else if (status === "CANCELLED") {
          acc.cancelled += 1;
        }
        return acc;
      },
      {
        total: 0,
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0,
        totalTravelers: 0,
        confirmedRevenue: 0,
      }
    );

    return {
      customerBookings,
      stats,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Get a single customer booking by ID.
   */
  async getCustomerBookingById(id: number) {
    const booking = await this.prisma.customerBooking.findUnique({
      where: { id },
      include: customerBookingInclude,
    });

    if (!booking) {
      throw new AppError("Customer booking not found.", 404);
    }

    return booking;
  }

  /**
   * Update a customer booking (status, paymentStatus, notes, passengers).
   * Server recalculates pricing if traveler count changes and adjusts departure seat counts.
   */
  async updateCustomerBooking(id: number, data: UpdateCustomerBookingInput) {
    const existing = await this.prisma.customerBooking.findUnique({
      where: { id },
      include: {
        departure: true,
        package: true,
        passengers: true,
      },
    });

    if (!existing) {
      throw new AppError("Customer booking not found.", 404);
    }

    const nextTravelers =
      data.totalTravelers ??
      (data.passengers ? data.passengers.length : existing.totalTravelers);

    if (data.passengers && data.passengers.length !== nextTravelers) {
      throw new AppError("Passenger count must match totalTravelers.", 400);
    }

    const prevCancelled = existing.status === CustomerBookingStatus.Cancelled;
    const nextStatus = data.status ?? (existing.status as CustomerBookingStatus);
    const nextCancelled = nextStatus === CustomerBookingStatus.Cancelled;

    // Seat delta calculation for the linked departure
    let seatDelta = 0;
    if (!prevCancelled && nextCancelled) {
      seatDelta = -existing.totalTravelers;
    } else if (prevCancelled && !nextCancelled) {
      seatDelta = nextTravelers;
    } else if (!prevCancelled && !nextCancelled) {
      seatDelta = nextTravelers - existing.totalTravelers;
    }

    if (seatDelta > 0) {
      const availableSeats = Math.max(
        0,
        existing.departure.totalSeats - existing.departure.bookedSeats
      );
      if (seatDelta > availableSeats) {
        throw new AppError(
          `Only ${availableSeats} additional seat(s) available on this departure.`,
          400
        );
      }
    }

    // Recalculate server pricing when traveler count changes
    let pricingUpdate: Prisma.CustomerBookingUpdateInput = {};
    if (nextTravelers !== existing.totalTravelers) {
      const unitPrice = Number(existing.departure.tripPrice ?? existing.package.prices ?? 0);
      const subtotal = Math.max(0, unitPrice * nextTravelers);
      const discountAmount = Math.min(subtotal, Number(existing.discountAmount || 0));
      const taxAmount = Number(existing.taxAmount || 0);
      const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount);

      const validatedPricing = customerBookingPricingSchema.parse({
        subtotal,
        discountAmount,
        taxAmount,
        totalAmount,
        currency: existing.currency,
      });

      pricingUpdate = {
        subtotal: new Prisma.Decimal(validatedPricing.subtotal.toFixed(2)),
        discountAmount: new Prisma.Decimal(validatedPricing.discountAmount.toFixed(2)),
        taxAmount: new Prisma.Decimal(validatedPricing.taxAmount.toFixed(2)),
        totalAmount: new Prisma.Decimal(validatedPricing.totalAmount.toFixed(2)),
      };
    }

    const updateData: Prisma.CustomerBookingUpdateInput = {
      ...pricingUpdate,
      totalTravelers: nextTravelers,
      status: nextStatus,
    };

    if (data.paymentStatus !== undefined) updateData.paymentStatus = data.paymentStatus;
    if (data.specialRequest !== undefined) updateData.specialRequest = data.specialRequest;
    if (data.couponCode !== undefined) updateData.couponCode = data.couponCode;
    if (data.cancellationReason !== undefined) {
      updateData.cancellationReason = data.cancellationReason;
    }

    if (data.confirmedAt !== undefined) {
      updateData.confirmedAt = data.confirmedAt;
    } else if (
      nextStatus === CustomerBookingStatus.Confirmed &&
      existing.status !== CustomerBookingStatus.Confirmed
    ) {
      updateData.confirmedAt = new Date();
    }

    if (data.cancelledAt !== undefined) {
      updateData.cancelledAt = data.cancelledAt;
    } else if (
      nextStatus === CustomerBookingStatus.Cancelled &&
      existing.status !== CustomerBookingStatus.Cancelled
    ) {
      updateData.cancelledAt = new Date();
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (seatDelta !== 0) {
        const nextBooked = Math.max(0, existing.departure.bookedSeats + seatDelta);
        const nextDepStatus =
          nextBooked >= existing.departure.totalSeats
            ? "FULL"
            : existing.departure.status === "FULL"
              ? "OPEN"
              : existing.departure.status;

        await tx.booking.update({
          where: { id: existing.departureId },
          data: {
            bookedSeats: nextBooked,
            status: nextDepStatus,
          },
        });
      }

      if (data.passengers) {
        await tx.bookingPassenger.deleteMany({
          where: { customerBookingId: id },
        });
        updateData.passengers = {
          create: data.passengers.map((p) => ({
            firstName: p.firstName,
            lastName: p.lastName,
            age: p.age ?? null,
            gender: p.gender ?? null,
            email: p.email ?? null,
            phone: p.phone ?? null,
            passportNumber: p.passportNumber ?? null,
            isPrimary: Boolean(p.isPrimary),
          })),
        };
      }

      return tx.customerBooking.update({
        where: { id },
        data: updateData,
        include: customerBookingInclude,
      });
    });

    return updated;
  }

  /**
   * Customer self-service: Get a single booking owned by the authenticated user.
   */
  async getMyCustomerBookingById(id: number, userId: number) {
    const booking = await this.prisma.customerBooking.findUnique({
      where: { id },
      include: customerBookingInclude,
    });

    if (!booking) {
      throw new AppError("Booking not found.", 404);
    }

    if (booking.userId !== userId) {
      throw new AppError("Forbidden: You do not have permission to view this booking.", 403);
    }

    return booking;
  }

  /**
   * Customer self-service: Cancel own booking (only if PENDING or CONFIRMED)
   * and atomically restore departure seats.
   */
  async cancelMyCustomerBooking(id: number, userId: number, reason?: string) {
    const existing = await this.prisma.customerBooking.findUnique({
      where: { id },
      include: { departure: true },
    });

    if (!existing) {
      throw new AppError("Booking not found.", 404);
    }

    if (existing.userId !== userId) {
      throw new AppError("Forbidden: You can only cancel your own bookings.", 403);
    }

    if (existing.status === CustomerBookingStatus.Cancelled) {
      throw new AppError("This booking is already cancelled.", 400);
    }

    if (existing.status === CustomerBookingStatus.Completed) {
      throw new AppError("Completed bookings cannot be cancelled.", 400);
    }

    return this.updateCustomerBooking(id, {
      status: CustomerBookingStatus.Cancelled,
      cancellationReason: reason?.trim() || "Cancelled by customer",
    });
  }

  /**
   * Quick admin review action: CONFIRM, CANCEL, or COMPLETE a customer booking.
   */
  async reviewCustomerBooking(id: number, data: ReviewCustomerBookingInput) {
    const statusMap: Record<ReviewCustomerBookingInput["action"], CustomerBookingStatus> = {
      CONFIRM: CustomerBookingStatus.Confirmed,
      CANCEL: CustomerBookingStatus.Cancelled,
      COMPLETE: CustomerBookingStatus.Completed,
    };

    const nextStatus = statusMap[data.action];
    return this.updateCustomerBooking(id, {
      status: nextStatus,
      ...(data.paymentStatus !== undefined ? { paymentStatus: data.paymentStatus } : {}),
      ...(data.action === "CANCEL"
        ? { cancellationReason: data.cancellationReason ?? "Cancelled by administrator" }
        : {}),
    });
  }

  /**
   * Delete a customer booking and restore departure seats if not already cancelled.
   */
  async deleteCustomerBooking(id: number) {
    const existing = await this.prisma.customerBooking.findUnique({
      where: { id },
      include: { departure: true },
    });

    if (!existing) {
      throw new AppError("Customer booking not found.", 404);
    }

    await this.prisma.$transaction(async (tx) => {
      if (existing.status !== CustomerBookingStatus.Cancelled) {
        const nextBooked = Math.max(0, existing.departure.bookedSeats - existing.totalTravelers);
        const nextDepStatus =
          existing.departure.status === "FULL" && nextBooked < existing.departure.totalSeats
            ? "OPEN"
            : existing.departure.status;

        await tx.booking.update({
          where: { id: existing.departureId },
          data: {
            bookedSeats: nextBooked,
            status: nextDepStatus,
          },
        });
      }

      await tx.customerBooking.delete({
        where: { id },
      });
    });

    return { message: "Customer booking deleted successfully." };
  }
}

export const customerBookingService = new CustomerBookingService();
