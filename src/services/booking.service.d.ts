import { PrismaClient } from "@prisma/client";
import { CreateBookingInput, UpdateBookingInput, BookingQuery } from "../validators/booking.validator";
export declare class BookingService {
    private readonly prisma;
    constructor(prisma?: PrismaClient);
    /**
     * Create a new booking / scheduled trip for an existing package
     */
    createBooking(data: CreateBookingInput): Promise<{
        id: number;
        packageId: number;
        departureTime: Date;
        departurePlace: string;
        arrivalTime: Date;
        arrivalPlace: string;
        captianName: string;
        vehicleNumber: string;
        vehicleName: string;
        totalSeats: number;
        bookedSeats: number;
        isWeekendTrip: boolean;
        isLastMinute: boolean;
        status: string;
        tripPrice: number | null;
        createdAt: Date;
        updatedAt: Date;
        availableSeats: number;
        package: {
            id: number;
            packageName: string;
            state: string;
            country: string;
            fromPlace: string;
            toPlace: string;
            totalDays: number;
            totalNights: number;
            activities: string;
            ratings: number;
            prices: number;
            overview: string;
            itenaries: string;
            inclusions: string;
            exclusions: string;
            otherInfo: string | null;
            importantDetails: string;
            isLuxury: boolean;
            isDomestic: boolean;
            isDevine: boolean;
            isRomantic: boolean;
            isHeritage: boolean;
            video: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    /**
     * Get all bookings with filtering and pagination
     */
    getAllBookings(query?: BookingQuery): Promise<{
        bookings: {
            id: number;
            packageId: number;
            departureTime: Date;
            departurePlace: string;
            arrivalTime: Date;
            arrivalPlace: string;
            captianName: string;
            vehicleNumber: string;
            vehicleName: string;
            totalSeats: number;
            bookedSeats: number;
            isWeekendTrip: boolean;
            isLastMinute: boolean;
            status: string;
            tripPrice: number | null;
            createdAt: Date;
            updatedAt: Date;
            availableSeats: number;
            package: {
                id: number;
                packageName: string;
                state: string;
                country: string;
                fromPlace: string;
                toPlace: string;
                totalDays: number;
                totalNights: number;
                activities: string;
                ratings: number;
                prices: number;
                overview: string;
                itenaries: string;
                inclusions: string;
                exclusions: string;
                otherInfo: string | null;
                importantDetails: string;
                isLuxury: boolean;
                isDomestic: boolean;
                isDevine: boolean;
                isRomantic: boolean;
                isHeritage: boolean;
                video: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
            };
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    /**
     * Get single booking by ID
     */
    getBookingById(id: number): Promise<{
        id: number;
        packageId: number;
        departureTime: Date;
        departurePlace: string;
        arrivalTime: Date;
        arrivalPlace: string;
        captianName: string;
        vehicleNumber: string;
        vehicleName: string;
        totalSeats: number;
        bookedSeats: number;
        isWeekendTrip: boolean;
        isLastMinute: boolean;
        status: string;
        tripPrice: number | null;
        createdAt: Date;
        updatedAt: Date;
        availableSeats: number;
        package: {
            id: number;
            packageName: string;
            state: string;
            country: string;
            fromPlace: string;
            toPlace: string;
            totalDays: number;
            totalNights: number;
            activities: string;
            ratings: number;
            prices: number;
            overview: string;
            itenaries: string;
            inclusions: string;
            exclusions: string;
            otherInfo: string | null;
            importantDetails: string;
            isLuxury: boolean;
            isDomestic: boolean;
            isDevine: boolean;
            isRomantic: boolean;
            isHeritage: boolean;
            video: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    /**
     * Update an existing booking
     */
    updateBooking(id: number, data: UpdateBookingInput): Promise<{
        id: number;
        packageId: number;
        departureTime: Date;
        departurePlace: string;
        arrivalTime: Date;
        arrivalPlace: string;
        captianName: string;
        vehicleNumber: string;
        vehicleName: string;
        totalSeats: number;
        bookedSeats: number;
        isWeekendTrip: boolean;
        isLastMinute: boolean;
        status: string;
        tripPrice: number | null;
        createdAt: Date;
        updatedAt: Date;
        availableSeats: number;
        package: {
            id: number;
            packageName: string;
            state: string;
            country: string;
            fromPlace: string;
            toPlace: string;
            totalDays: number;
            totalNights: number;
            activities: string;
            ratings: number;
            prices: number;
            overview: string;
            itenaries: string;
            inclusions: string;
            exclusions: string;
            otherInfo: string | null;
            importantDetails: string;
            isLuxury: boolean;
            isDomestic: boolean;
            isDevine: boolean;
            isRomantic: boolean;
            isHeritage: boolean;
            video: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
    }>;
    /**
     * Delete a booking by ID
     */
    deleteBooking(id: number): Promise<{
        message: string;
    }>;
    /** Filter helper methods */
    getWeekendBookings(query?: BookingQuery): Promise<{
        bookings: {
            id: number;
            packageId: number;
            departureTime: Date;
            departurePlace: string;
            arrivalTime: Date;
            arrivalPlace: string;
            captianName: string;
            vehicleNumber: string;
            vehicleName: string;
            totalSeats: number;
            bookedSeats: number;
            isWeekendTrip: boolean;
            isLastMinute: boolean;
            status: string;
            tripPrice: number | null;
            createdAt: Date;
            updatedAt: Date;
            availableSeats: number;
            package: {
                id: number;
                packageName: string;
                state: string;
                country: string;
                fromPlace: string;
                toPlace: string;
                totalDays: number;
                totalNights: number;
                activities: string;
                ratings: number;
                prices: number;
                overview: string;
                itenaries: string;
                inclusions: string;
                exclusions: string;
                otherInfo: string | null;
                importantDetails: string;
                isLuxury: boolean;
                isDomestic: boolean;
                isDevine: boolean;
                isRomantic: boolean;
                isHeritage: boolean;
                video: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
            };
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getLastMinuteBookings(query?: BookingQuery): Promise<{
        bookings: {
            id: number;
            packageId: number;
            departureTime: Date;
            departurePlace: string;
            arrivalTime: Date;
            arrivalPlace: string;
            captianName: string;
            vehicleNumber: string;
            vehicleName: string;
            totalSeats: number;
            bookedSeats: number;
            isWeekendTrip: boolean;
            isLastMinute: boolean;
            status: string;
            tripPrice: number | null;
            createdAt: Date;
            updatedAt: Date;
            availableSeats: number;
            package: {
                id: number;
                packageName: string;
                state: string;
                country: string;
                fromPlace: string;
                toPlace: string;
                totalDays: number;
                totalNights: number;
                activities: string;
                ratings: number;
                prices: number;
                overview: string;
                itenaries: string;
                inclusions: string;
                exclusions: string;
                otherInfo: string | null;
                importantDetails: string;
                isLuxury: boolean;
                isDomestic: boolean;
                isDevine: boolean;
                isRomantic: boolean;
                isHeritage: boolean;
                video: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
            };
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getBookingsByPackageId(packageId: number, query?: BookingQuery): Promise<{
        bookings: {
            id: number;
            packageId: number;
            departureTime: Date;
            departurePlace: string;
            arrivalTime: Date;
            arrivalPlace: string;
            captianName: string;
            vehicleNumber: string;
            vehicleName: string;
            totalSeats: number;
            bookedSeats: number;
            isWeekendTrip: boolean;
            isLastMinute: boolean;
            status: string;
            tripPrice: number | null;
            createdAt: Date;
            updatedAt: Date;
            availableSeats: number;
            package: {
                id: number;
                packageName: string;
                state: string;
                country: string;
                fromPlace: string;
                toPlace: string;
                totalDays: number;
                totalNights: number;
                activities: string;
                ratings: number;
                prices: number;
                overview: string;
                itenaries: string;
                inclusions: string;
                exclusions: string;
                otherInfo: string | null;
                importantDetails: string;
                isLuxury: boolean;
                isDomestic: boolean;
                isDevine: boolean;
                isRomantic: boolean;
                isHeritage: boolean;
                video: string | null;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
            };
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
}
export declare const bookingService: BookingService;
//# sourceMappingURL=booking.service.d.ts.map