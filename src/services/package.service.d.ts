import { PrismaClient } from "@prisma/client";
import { CreatePackageInput, UpdatePackageInput, PackageQuery } from "../validators/package.validator";
export declare class PackageService {
    private readonly prisma;
    constructor(prisma?: PrismaClient);
    /**
     * Create a new package
     */
    createPackage(data: CreatePackageInput): Promise<{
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
    }>;
    /**
     * Get all packages with optional search, category flags, and pagination
     */
    getAllPackages(query?: PackageQuery): Promise<{
        packages: ({
            _count: {
                bookings: number;
            };
        } & {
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
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    /**
     * Get a package by primary key ID (includes scheduled bookings)
     */
    getPackageById(id: number): Promise<{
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
        }[];
    } & {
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
    }>;
    /**
     * Update an existing package by ID
     */
    updatePackage(id: number, data: UpdatePackageInput): Promise<{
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
    }>;
    /**
     * Delete a package by ID
     */
    deletePackage(id: number): Promise<{
        message: string;
    }>;
    /** Category filters convenience methods */
    getLuxuryPackages(query?: PackageQuery): Promise<{
        packages: ({
            _count: {
                bookings: number;
            };
        } & {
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
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getDomesticPackages(query?: PackageQuery): Promise<{
        packages: ({
            _count: {
                bookings: number;
            };
        } & {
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
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getDevinePackages(query?: PackageQuery): Promise<{
        packages: ({
            _count: {
                bookings: number;
            };
        } & {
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
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getRomanticPackages(query?: PackageQuery): Promise<{
        packages: ({
            _count: {
                bookings: number;
            };
        } & {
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
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    getHeritagePackages(query?: PackageQuery): Promise<{
        packages: ({
            _count: {
                bookings: number;
            };
        } & {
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
        })[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
}
export declare const packageService: PackageService;
//# sourceMappingURL=package.service.d.ts.map