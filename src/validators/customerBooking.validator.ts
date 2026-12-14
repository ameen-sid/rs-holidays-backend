import { z } from "zod";
import {
  CustomerBookingStatus,
  CustomerBookingPaymentStatus,
  PassengerGender,
  CustomerBookingPricing,
} from "../utils/types/customer-booking.types";

const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

const optionalTrimmedString = (maxLength: number) =>
  z
    .preprocess((val) => {
      if (typeof val === "string" && val.trim() === "") return undefined;
      return val;
    }, z.string().trim().max(maxLength).optional().nullable());

export const nonNegativeAmountSchema = z.coerce
  .number({ message: "Amount must be a valid number" })
  .finite("Amount must be a finite number")
  .min(0, "Amount cannot be negative");

/**
 * Server-side monetary breakdown validator.
 * Used internally after the server computes authoritative pricing from
 * package/departure records.
 */
export const customerBookingPricingSchema = z
  .object({
    subtotal: nonNegativeAmountSchema,
    discountAmount: nonNegativeAmountSchema.default(0),
    taxAmount: nonNegativeAmountSchema.default(0),
    totalAmount: nonNegativeAmountSchema,
    currency: z.string().trim().toUpperCase().min(3).max(10).default("INR"),
  })
  .refine((data) => data.discountAmount <= data.subtotal, {
    message: "Discount amount cannot exceed subtotal",
    path: ["discountAmount"],
  });

export const bookingPassengerSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Passenger first name is required")
    .max(100, "Passenger first name must be at most 100 characters"),
  lastName: z
    .string()
    .trim()
    .min(1, "Passenger last name is required")
    .max(100, "Passenger last name must be at most 100 characters"),
  age: z.coerce
    .number({ message: "Age must be a valid number" })
    .int("Age must be a whole number")
    .min(0, "Age cannot be negative")
    .max(150, "Age must be a realistic value")
    .optional()
    .nullable(),
  gender: z
    .preprocess((val) => {
      if (typeof val === "string") {
        const normalized = val.trim().toUpperCase();
        return normalized === "" ? undefined : normalized;
      }
      return val;
    }, z.nativeEnum(PassengerGender).optional().nullable()),
  email: z
    .preprocess((val) => {
      if (typeof val === "string" && val.trim() === "") return undefined;
      return val;
    }, z.string().trim().toLowerCase().email("Invalid passenger email address").max(255).optional().nullable()),
  phone: z
    .preprocess((val) => {
      if (typeof val === "string" && val.trim() === "") return undefined;
      return val;
    }, z.string().trim().regex(PHONE_REGEX, "Invalid passenger phone number format").max(20).optional().nullable()),
  passportNumber: optionalTrimmedString(50),
  isPrimary: z.coerce.boolean().optional().default(false),
});

export const updateBookingPassengerSchema = bookingPassengerSchema.partial().extend({
  id: z.coerce.number().int().positive("Invalid passenger ID").optional(),
});

/**
 * Customer booking creation request schema.
 * Intentionally excludes monetary totals (subtotal, discountAmount, taxAmount,
 * totalAmount) so client-supplied prices are never accepted as authoritative.
 */
export const createCustomerBookingSchema = z
  .object({
    userId: z.coerce.number().int().positive("Valid user ID is required"),
    packageId: z.coerce.number().int().positive("Valid package ID is required"),
    departureId: z.coerce.number().int().positive("Valid departure ID is required"),
    totalTravelers: z.coerce
      .number({ message: "Total travelers must be a valid number" })
      .int("Total travelers must be an integer")
      .positive("Total travelers must be at least 1"),
    passengers: z
      .array(bookingPassengerSchema)
      .min(1, "At least one passenger is required"),
    currency: z.string().trim().toUpperCase().min(3).max(10).optional().default("INR"),
    specialRequest: optionalTrimmedString(1000),
    couponCode: optionalTrimmedString(50),
  })
  .refine((data) => data.passengers.length === data.totalTravelers, {
    message: "Passenger count must match totalTravelers",
    path: ["passengers"],
  })
  .refine((data) => data.passengers.some((passenger) => passenger.isPrimary), {
    message: "At least one passenger must be marked as primary",
    path: ["passengers"],
  });

/**
 * Customer booking update schema.
 * Excludes client-supplied monetary totals; pricing recalculations must be
 * performed server-side and validated with customerBookingPricingSchema.
 */
export const updateCustomerBookingSchema = z
  .object({
    totalTravelers: z.coerce
      .number({ message: "Total travelers must be a valid number" })
      .int("Total travelers must be an integer")
      .positive("Total travelers must be at least 1")
      .optional(),
    passengers: z
      .array(bookingPassengerSchema)
      .min(1, "At least one passenger is required")
      .optional(),
    status: z.nativeEnum(CustomerBookingStatus).optional(),
    paymentStatus: z.nativeEnum(CustomerBookingPaymentStatus).optional(),
    specialRequest: optionalTrimmedString(1000),
    couponCode: optionalTrimmedString(50),
    confirmedAt: z.coerce.date().optional().nullable(),
    cancelledAt: z.coerce.date().optional().nullable(),
    cancellationReason: optionalTrimmedString(500),
  })
  .refine(
    (data) => {
      if (data.passengers !== undefined && data.totalTravelers !== undefined) {
        return data.passengers.length === data.totalTravelers;
      }
      return true;
    },
    {
      message: "Passenger count must match totalTravelers",
      path: ["passengers"],
    }
  )
  .refine(
    (data) => {
      if (data.passengers !== undefined) {
        return data.passengers.some((passenger) => passenger.isPrimary);
      }
      return true;
    },
    {
      message: "At least one passenger must be marked as primary",
      path: ["passengers"],
    }
  );

export const reviewCustomerBookingSchema = z
  .object({
    action: z.enum(["CONFIRM", "CANCEL", "COMPLETE"]),
    cancellationReason: optionalTrimmedString(500),
    paymentStatus: z.nativeEnum(CustomerBookingPaymentStatus).optional(),
  })
  .refine(
    (data) => {
      if (data.action === "CANCEL" && data.cancellationReason !== undefined && data.cancellationReason !== null) {
        return data.cancellationReason.trim().length > 0;
      }
      return true;
    },
    {
      message: "Cancellation reason cannot be empty",
      path: ["cancellationReason"],
    }
  );

export const assignDepartureSchema = z.object({
  departureId: z.coerce.number().int().positive("Valid departure ID is required"),
});

export const customerBookingIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid customer booking ID"),
});

export const customerBookingQuerySchema = z.object({
  userId: z.coerce.number().int().positive().optional(),
  packageId: z.coerce.number().int().positive().optional(),
  departureId: z.coerce.number().int().positive().optional(),
  status: z.nativeEnum(CustomerBookingStatus).optional(),
  paymentStatus: z.nativeEnum(CustomerBookingPaymentStatus).optional(),
  bookingReference: z.string().trim().optional(),
  search: z.string().trim().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type BookingPassengerInput = z.infer<typeof bookingPassengerSchema>;
export type UpdateBookingPassengerInput = z.infer<typeof updateBookingPassengerSchema>;
export type CreateCustomerBookingInput = z.infer<typeof createCustomerBookingSchema>;
export type UpdateCustomerBookingInput = z.infer<typeof updateCustomerBookingSchema>;
export type ReviewCustomerBookingInput = z.infer<typeof reviewCustomerBookingSchema>;
export type CustomerBookingIdParam = z.infer<typeof customerBookingIdParamSchema>;
export type CustomerBookingQueryInput = z.infer<typeof customerBookingQuerySchema>;
export type CustomerBookingPricingInput = z.infer<typeof customerBookingPricingSchema>;

export interface CreateCustomerBookingServiceInput extends CreateCustomerBookingInput {
  pricing: CustomerBookingPricing;
}
