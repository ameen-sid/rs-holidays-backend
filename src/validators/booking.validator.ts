import { z } from "zod";

export const createBookingSchema = z
  .object({
    packageId: z.coerce.number().int().positive("Package ID is required"),
    departureTime: z.coerce.date({ message: "Invalid departure date/time" }),
    departurePlace: z.string().trim().min(1, "Departure place is required").max(255),
    arrivalTime: z.coerce.date({ message: "Invalid arrival date/time" }),
    arrivalPlace: z.string().trim().min(1, "Arrival place is required").max(255),
    captianName: z.string().trim().min(1, "Captain name is required").max(150),
    vehicleNumber: z.string().trim().min(1, "Vehicle number is required").max(50),
    vehicleName: z.string().trim().min(1, "Vehicle name is required").max(100),
    totalSeats: z.coerce.number().int().min(1, "Total seats must be at least 1"),
    bookedSeats: z.coerce.number().int().min(0, "Booked seats cannot be negative").optional().default(0),
    isWeekendTrip: z.coerce.boolean().optional().default(false),
    isLastMinute: z.coerce.boolean().optional().default(false),
    status: z.enum(["OPEN", "FAST_FILLING", "FULL", "COMPLETED", "CANCELLED"]).optional().default("OPEN"),
    tripPrice: z.coerce.number().int().min(0).optional().nullable(),
  })
  .refine((data) => data.bookedSeats <= data.totalSeats, {
    message: "Booked seats cannot exceed total seats",
    path: ["bookedSeats"],
  })
  .refine((data) => data.arrivalTime > data.departureTime, {
    message: "Arrival time must be after departure time",
    path: ["arrivalTime"],
  });

export const updateBookingSchema = z
  .object({
    packageId: z.coerce.number().int().positive().optional(),
    departureTime: z.coerce.date().optional(),
    departurePlace: z.string().trim().min(1).max(255).optional(),
    arrivalTime: z.coerce.date().optional(),
    arrivalPlace: z.string().trim().min(1).max(255).optional(),
    captianName: z.string().trim().min(1).max(150).optional(),
    vehicleNumber: z.string().trim().min(1).max(50).optional(),
    vehicleName: z.string().trim().min(1).max(100).optional(),
    totalSeats: z.coerce.number().int().min(1).optional(),
    bookedSeats: z.coerce.number().int().min(0).optional(),
    isWeekendTrip: z.coerce.boolean().optional(),
    isLastMinute: z.coerce.boolean().optional(),
    status: z.enum(["OPEN", "FAST_FILLING", "FULL", "COMPLETED", "CANCELLED"]).optional(),
    tripPrice: z.coerce.number().int().min(0).optional().nullable(),
  });

export const bookingIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid booking ID"),
});

export const bookingQuerySchema = z.object({
  packageId: z.coerce.number().int().positive().optional(),
  isWeekendTrip: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isLastMinute: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  status: z.string().trim().optional(),
  search: z.string().trim().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export interface BookingQuery {
  packageId?: number | undefined;
  isWeekendTrip?: boolean | undefined;
  isLastMinute?: boolean | undefined;
  status?: string | undefined;
  search?: string | undefined;
  fromDate?: Date | undefined;
  toDate?: Date | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type BookingIdParam = z.infer<typeof bookingIdParamSchema>;

