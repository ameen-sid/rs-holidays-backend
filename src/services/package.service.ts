import { PrismaClient, Prisma } from "@prisma/client";
import { prisma as defaultPrisma } from "../database/prisma";
import { AppError } from "../utils/helpers/app-error";
import {
  CreatePackageInput,
  UpdatePackageInput,
  PackageQuery,
} from "../validators/package.validator";

export class PackageService {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  /**
   * Create a new package
   */
  async createPackage(data: CreatePackageInput) {
    const newPackage = await this.prisma.allPackages.create({
      data: {
        packageName: data.packageName,
        totalDays: data.totalDays,
        totalNights: data.totalNights,
        fromPlace: data.fromPlace,
        toPlace: data.toPlace,
        departureTime: data.departureTime,
        arrivalTime: data.arrivalTime,
        totalDuration: data.totalDuration,
        includedInPackage: data.includedInPackage,
        packageDescription: data.packageDescription,
        activities: data.activities,
        packageHighlights: data.packageHighlights,
        itenary: data.itenary,
        inclusions: data.inclusions,
        exclusions: data.exclusions,
        price: data.price,
        ratings: data.ratings,
        importantDetails: data.importantDetails,
        totalSeats: data.totalSeats,
        availableSeats: data.availableSeats,
        occupiedSeats: data.occupiedSeats,
        packageVideo: data.packageVideo,
        category: data.category,
        isLastMinute: data.isLastMinute,
        isLuxury: data.isLuxury,
        isActive: data.isActive,
      },
    });

    return newPackage;
  }

  /**
   * Get all packages with optional search, category, luxury, last-minute, and active filters
   */
  async getAllPackages(query?: PackageQuery) {
    const page = query?.page && query.page > 0 ? query.page : 1;
    const limit = query?.limit && query.limit > 0 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AllPackagesWhereInput = {};

    if (query?.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query?.category) {
      where.category = query.category.toUpperCase();
    }

    if (query?.isLuxury !== undefined) {
      where.isLuxury = query.isLuxury;
    }

    if (query?.isLastMinute !== undefined) {
      where.isLastMinute = query.isLastMinute;
    }

    if (query?.search && query.search.trim().length > 0) {
      const search = query.search.trim();
      where.OR = [
        { packageName: { contains: search } },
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
   * Convenience method to fetch luxury packages
   */
  async getLuxuryPackages(query?: PackageQuery) {
    return this.getAllPackages({
      ...query,
      isLuxury: true,
      isActive: query?.isActive !== undefined ? query.isActive : true,
    });
  }

  /**
   * Convenience method to fetch last minute packages
   */
  async getLastMinutePackages(query?: PackageQuery) {
    return this.getAllPackages({
      ...query,
      isLastMinute: true,
      isActive: query?.isActive !== undefined ? query.isActive : true,
    });
  }

  /**
   * Get a package by primary key ID
   */
  async getPackageById(id: number) {
    const singlePackage = await this.prisma.allPackages.findUnique({
      where: { id },
    });

    if (!singlePackage) {
      throw new AppError("Package not found", 404);
    }

    return singlePackage;
  }

  /**
   * Update an existing package by ID
   */
  async updatePackage(id: number, data: UpdatePackageInput) {
    const existingPackage = await this.prisma.allPackages.findUnique({
      where: { id },
    });

    if (!existingPackage) {
      throw new AppError("Package not found", 404);
    }

    const updateData: Prisma.AllPackagesUpdateInput = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        (updateData as Record<string, unknown>)[key] = value;
      }
    }

    // Auto-adjust availableSeats if totalSeats or occupiedSeats are changed and availableSeats not explicitly provided
    if (
      (data.totalSeats !== undefined || data.occupiedSeats !== undefined) &&
      data.availableSeats === undefined
    ) {
      const total = data.totalSeats !== undefined ? data.totalSeats : existingPackage.totalSeats;
      const occupied =
        data.occupiedSeats !== undefined ? data.occupiedSeats : existingPackage.occupiedSeats;
      updateData.availableSeats = Math.max(0, total - occupied);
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
  async deletePackage(id: number) {
    const existingPackage = await this.prisma.allPackages.findUnique({
      where: { id },
    });

    if (!existingPackage) {
      throw new AppError("Package not found", 404);
    }

    await this.prisma.allPackages.delete({
      where: { id },
    });

    return { message: "Package deleted successfully" };
  }
}

export const packageService = new PackageService();
