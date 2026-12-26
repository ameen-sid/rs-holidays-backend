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
        images: data.images ?? null,
        isActive: data.isActive,
      },
    });

    return newPackage;
  }

  /**
   * Get all packages with optional search, category flags, and pagination
   */
  async getAllPackages(query?: PackageQuery) {
    const page = query?.page && query.page > 0 ? query.page : 1;
    const limit = query?.limit && query.limit > 0 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AllPackagesWhereInput = {};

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

    if (query?.isLastMinute !== undefined) {
      where.bookings = query.isLastMinute
        ? { some: { isLastMinute: true } }
        : { none: { isLastMinute: true } };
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

    const [rawPackages, total] = await Promise.all([
      this.prisma.allPackages.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { bookings: true },
          },
          bookings: {
            where: { isLastMinute: true },
            select: {
              id: true,
              isLastMinute: true,
              departureTime: true,
              tripPrice: true,
            },
          },
        },
      }),
      this.prisma.allPackages.count({ where }),
    ]);

    const packages = rawPackages.map((pkg) => ({
      ...pkg,
      isLastMinute: pkg.bookings.length > 0,
    }));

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
  async getPackageById(id: number) {
    const singlePackage = await this.prisma.allPackages.findUnique({
      where: { id },
      include: {
        bookings: {
          orderBy: { departureTime: "asc" },
        },
      },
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

  /** Category filters convenience methods */
  async getLuxuryPackages(query?: PackageQuery) {
    return this.getAllPackages({ ...query, isLuxury: true });
  }

  async getDomesticPackages(query?: PackageQuery) {
    return this.getAllPackages({ ...query, isDomestic: true });
  }

  async getDevinePackages(query?: PackageQuery) {
    return this.getAllPackages({ ...query, isDevine: true });
  }

  async getRomanticPackages(query?: PackageQuery) {
    return this.getAllPackages({ ...query, isRomantic: true });
  }

  async getHeritagePackages(query?: PackageQuery) {
    return this.getAllPackages({ ...query, isHeritage: true });
  }

  async getLastMinutePackages(query?: PackageQuery) {
    return this.getAllPackages({ ...query, isLastMinute: true });
  }
}

export const packageService = new PackageService();
