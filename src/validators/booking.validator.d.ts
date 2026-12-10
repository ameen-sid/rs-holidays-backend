import { z } from "zod";
export declare const createBookingSchema: z.ZodObject<{
    packageId: z.ZodCoercedNumber<unknown>;
    departureTime: z.ZodCoercedDate<unknown>;
    departurePlace: z.ZodString;
    arrivalTime: z.ZodCoercedDate<unknown>;
    arrivalPlace: z.ZodString;
    captianName: z.ZodString;
    vehicleNumber: z.ZodString;
    vehicleName: z.ZodString;
    totalSeats: z.ZodCoercedNumber<unknown>;
    bookedSeats: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    isWeekendTrip: z.ZodDefault<z.ZodOptional<z.ZodCoercedBoolean<unknown>>>;
    isLastMinute: z.ZodDefault<z.ZodOptional<z.ZodCoercedBoolean<unknown>>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        CANCELLED: "CANCELLED";
        COMPLETED: "COMPLETED";
        FAST_FILLING: "FAST_FILLING";
        FULL: "FULL";
        OPEN: "OPEN";
    }>>>;
    tripPrice: z.ZodNullable<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
}, z.core.$strip>;
export declare const updateBookingSchema: z.ZodObject<{
    packageId: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    departureTime: z.ZodOptional<z.ZodCoercedDate<unknown>>;
    departurePlace: z.ZodOptional<z.ZodString>;
    arrivalTime: z.ZodOptional<z.ZodCoercedDate<unknown>>;
    arrivalPlace: z.ZodOptional<z.ZodString>;
    captianName: z.ZodOptional<z.ZodString>;
    vehicleNumber: z.ZodOptional<z.ZodString>;
    vehicleName: z.ZodOptional<z.ZodString>;
    totalSeats: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    bookedSeats: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    isWeekendTrip: z.ZodOptional<z.ZodCoercedBoolean<unknown>>;
    isLastMinute: z.ZodOptional<z.ZodCoercedBoolean<unknown>>;
    status: z.ZodOptional<z.ZodEnum<{
        CANCELLED: "CANCELLED";
        COMPLETED: "COMPLETED";
        FAST_FILLING: "FAST_FILLING";
        FULL: "FULL";
        OPEN: "OPEN";
    }>>;
    tripPrice: z.ZodNullable<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
}, z.core.$strip>;
export declare const bookingIdParamSchema: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const bookingQuerySchema: z.ZodObject<{
    packageId: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    isWeekendTrip: z.ZodPreprocess<z.ZodOptional<z.ZodBoolean>, unknown>;
    isLastMinute: z.ZodPreprocess<z.ZodOptional<z.ZodBoolean>, unknown>;
    status: z.ZodOptional<z.ZodString>;
    search: z.ZodOptional<z.ZodString>;
    fromDate: z.ZodOptional<z.ZodCoercedDate<unknown>>;
    toDate: z.ZodOptional<z.ZodCoercedDate<unknown>>;
    page: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
}, z.core.$strip>;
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
//# sourceMappingURL=booking.validator.d.ts.map