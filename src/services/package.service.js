"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.packageService = exports.PackageService = void 0;
const prisma_1 = require("../database/prisma");
const app_error_1 = require("../utils/helpers/app-error");
class PackageService {
    prisma;
    constructor(prisma = prisma_1.prisma) {
        this.prisma = prisma;
    }
    /**
     * Create a new package
     */
    async createPackage(data) {
        const newPackage = await this.prisma.allPackages.create({
            data: {
                packageName: data.packageName,
                state: data.state,
                country: data.country,
                fromPlace: data.fromPlace,
                toPlace: data.toPlace,
                totalDays: data.totalDays,
                totalNights: data.totalNights,
                activities: data.activities,
                ratings: data.ratings,
                prices: data.prices,
                overview: data.overview,
                itenaries: data.itenaries,
                inclusions: data.inclusions,
                exclusions: data.exclusions,
                otherInfo: data.otherInfo,
                importantDetails: data.importantDetails,
                isLuxury: data.isLuxury,
                isDomestic: data.isDomestic,
                isDevine: data.isDevine,
                isRomantic: data.isRomantic,
                isHeritage: data.isHeritage,
                video: data.video,
                isActive: data.isActive,
            },
        });
        return newPackage;
    }
    /**
     * Get all packages with optional search, category flags, and pagination
     */
    async getAllPackages(query) {
        const page = query?.page && query.page > 0 ? query.page : 1;
        const limit = query?.limit && query.limit > 0 ? query.limit : 20;
        const skip = (page - 1) * limit;
        const where = {};
        if (query?.isActive !== undefined) {
            where.isActive = Boolean(query.isActive);
        }
        if (query?.state) {
            where.state = { contains: query.state };
        }
        if (query?.country) {
            where.country = { contains: query.country };
        }
        if (query?.fromPlace) {
            where.fromPlace = { contains: query.fromPlace };
        }
        if (query?.toPlace) {
            where.toPlace = { contains: query.toPlace };
        }
        if (query?.isLuxury !== undefined) {
            where.isLuxury = Boolean(query.isLuxury);
        }
        if (query?.isDomestic !== undefined) {
            where.isDomestic = Boolean(query.isDomestic);
        }
        if (query?.isDevine !== undefined) {
            where.isDevine = Boolean(query.isDevine);
        }
        if (query?.isRomantic !== undefined) {
            where.isRomantic = Boolean(query.isRomantic);
        }
        if (query?.isHeritage !== undefined) {
            where.isHeritage = Boolean(query.isHeritage);
        }
        if (query?.search && query.search.trim().length > 0) {
            const search = query.search.trim();
            where.OR = [
                { packageName: { contains: search } },
                { state: { contains: search } },
                { country: { contains: search } },
                { fromPlace: { contains: search } },
                { toPlace: { contains: search } },
            ];
        }
        const [packages, total] = await Promise.all([
            this.prisma.allPackages.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" },
                include: {
                    _count: {
                        select: { bookings: true },
                    },
                },
            }),
            this.prisma.allPackages.count({ where }),
        ]);
        return {
            packages,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1,
            },
        };
    }
    /**
     * Get a package by primary key ID (includes scheduled bookings)
     */
    async getPackageById(id) {
        const singlePackage = await this.prisma.allPackages.findUnique({
            where: { id },
            include: {
                bookings: {
                    orderBy: { departureTime: "asc" },
                },
            },
        });
        if (!singlePackage) {
            throw new app_error_1.AppError("Package not found", 404);
        }
        return singlePackage;
    }
    /**
     * Update an existing package by ID
     */
    async updatePackage(id, data) {
        const existingPackage = await this.prisma.allPackages.findUnique({
            where: { id },
        });
        if (!existingPackage) {
            throw new app_error_1.AppError("Package not found", 404);
        }
        const updateData = {};
        for (const [key, value] of Object.entries(data)) {
            if (value !== undefined) {
                updateData[key] = value;
            }
        }
        const updatedPackage = await this.prisma.allPackages.update({
            where: { id },
            data: updateData,
        });
        return updatedPackage;
    }
    /**
     * Delete a package by ID
     */
    async deletePackage(id) {
        const existingPackage = await this.prisma.allPackages.findUnique({
            where: { id },
        });
        if (!existingPackage) {
            throw new app_error_1.AppError("Package not found", 404);
        }
        await this.prisma.allPackages.delete({
            where: { id },
        });
        return { message: "Package deleted successfully" };
    }
    /** Category filters convenience methods */
    async getLuxuryPackages(query) {
        return this.getAllPackages({ ...query, isLuxury: true });
    }
    async getDomesticPackages(query) {
        return this.getAllPackages({ ...query, isDomestic: true });
    }
    async getDevinePackages(query) {
        return this.getAllPackages({ ...query, isDevine: true });
    }
    async getRomanticPackages(query) {
        return this.getAllPackages({ ...query, isRomantic: true });
    }
    async getHeritagePackages(query) {
        return this.getAllPackages({ ...query, isHeritage: true });
    }
}
exports.PackageService = PackageService;
exports.packageService = new PackageService();
//# sourceMappingURL=package.service.js.map