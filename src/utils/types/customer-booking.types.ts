export enum CustomerBookingStatus {
  Pending = "PENDING",
  Confirmed = "CONFIRMED",
  Cancelled = "CANCELLED",
  Completed = "COMPLETED",
}

export const CUSTOMER_BOOKING_STATUSES = Object.values(CustomerBookingStatus);

export enum CustomerBookingPaymentStatus {
  Unpaid = "UNPAID",
  PartiallyPaid = "PARTIALLY_PAID",
  Paid = "PAID",
  Refunded = "REFUNDED",
  Failed = "FAILED",
}

export const CUSTOMER_BOOKING_PAYMENT_STATUSES = Object.values(CustomerBookingPaymentStatus);

export enum PassengerGender {
  Male = "MALE",
  Female = "FEMALE",
  Other = "OTHER",
  PreferNotToSay = "PREFER_NOT_TO_SAY",
}

export const PASSENGER_GENDERS = Object.values(PassengerGender);

export interface BookingPassengerResponse {
  id: number;
  customerBookingId: number;
  firstName: string;
  lastName: string;
  age: number | null;
  gender: string | null;
  email: string | null;
  phone: string | null;
  passportNumber: string | null;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Server-calculated pricing breakdown for a customer booking.
 * Monetary totals must always be computed on the server from authoritative
 * package/departure pricing and never trusted from client input.
 */
export interface CustomerBookingPricing {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
}

export interface CustomerBookingResponse {
  id: number;
  bookingReference: string;
  userId: number;
  packageId: number;
  departureId: number;
  totalTravelers: number;
  bookingDate: Date;
  subtotal: string | number;
  discountAmount: string | number;
  taxAmount: string | number;
  totalAmount: string | number;
  currency: string;
  status: string;
  paymentStatus: string;
  specialRequest: string | null;
  couponCode: string | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  passengers?: BookingPassengerResponse[] | undefined;
}

export interface CustomerBookingQuery {
  userId?: number | undefined;
  packageId?: number | undefined;
  departureId?: number | undefined;
  status?: string | undefined;
  paymentStatus?: string | undefined;
  bookingReference?: string | undefined;
  fromDate?: Date | undefined;
  toDate?: Date | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export interface CustomerBookingPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CustomerBookingListResponse {
  customerBookings: CustomerBookingResponse[];
  pagination: CustomerBookingPagination;
}
