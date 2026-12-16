import { PrismaClient, Prisma } from "@prisma/client";
import { prisma as defaultPrisma } from "../database/prisma";
import { AppError } from "../utils/helpers/app-error";
import {
    CreateCouponInput,
    UpdateCouponInput,
    ValidateCouponInput,
    CouponQuery,
} from "../validators/coupon.validator";

const couponInclude = {
    applicablePackages: {
        include: {
            package: {
                select: {
                    id: true,
                    packageName: true,
                    state: true,
                    toPlace: true,
                    prices: true,
                },
            },
        },
    },
};

export class DiscountService {
    constructor(private readonly prisma: PrismaClient = defaultPrisma) { }

    /**
     * Create a new discount coupon
     */
    async createCoupon(data: CreateCouponInput) {
        const existing = await this.prisma.discountCoupon.findFirst({
            where: {
                OR: [{ couponCode: data.couponCode }, { title: data.title }],
            },
        });

        if (existing) {
            if (existing.couponCode === data.couponCode) {
                throw new AppError(`Coupon code "${data.couponCode}" already exists.`, 409);
            }
            throw new AppError(`Coupon title "${data.title}" already exists.`, 409);
        }

        const uniquePackageIds = data.isApplicableToAll
            ? []
            : Array.from(new Set(data.packageIds || []));

        if (uniquePackageIds.length > 0) {
            const foundPackages = await this.prisma.allPackages.findMany({
                where: { id: { in: uniquePackageIds } },
                select: { id: true },
            });

            if (foundPackages.length !== uniquePackageIds.length) {
                throw new AppError("One or more selected packages do not exist.", 400);
            }
        }

        const coupon = await this.prisma.discountCoupon.create({
            data: {
                couponCode: data.couponCode,
                title: data.title,
                description: data.description,
                discountType: data.discountType,
                discountAmount: data.discountAmount,
                minBookingAmount: data.minBookingAmount,
                maxBookingAmount: data.maxBookingAmount,
                validFrom: data.validFrom,
                validUntil: data.validUntil,
                redemptionLimit: data.redemptionLimit,
                usageLimit: data.usageLimit,
                isApplicableToAll: data.isApplicableToAll,
                isActive: data.isActive,
                ...(uniquePackageIds.length > 0
                    ? {
                        applicablePackages: {
                            create: uniquePackageIds.map((packageId) => ({ packageId })),
                        },
                    }
                    : {}),
            },
            include: couponInclude,
        });

        return coupon;
    }

    /**
     * Get all coupons with filtering and pagination
     */
    async getAllCoupons(query?: CouponQuery) {
        const page = query?.page && query.page > 0 ? query.page : 1;
        const limit = query?.limit && query.limit > 0 ? query.limit : 20;
        const skip = (page - 1) * limit;

        const where: Prisma.DiscountCouponWhereInput = {};

        if (query?.discountType) {
            where.discountType = query.discountType;
        }

        if (query?.isActive !== undefined) {
            where.isActive = Boolean(query.isActive);
        }

        if (query?.isApplicableToAll !== undefined) {
            where.isApplicableToAll = Boolean(query.isApplicableToAll);
        }

        if (query?.search && query.search.trim().length > 0) {
            const search = query.search.trim();
            where.OR = [
                { couponCode: { contains: search } },
                { title: { contains: search } },
                { description: { contains: search } },
            ];
        }

        const [coupons, total] = await Promise.all([
            this.prisma.discountCoupon.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" },
                include: couponInclude,
            }),
            this.prisma.discountCoupon.count({ where }),
        ]);

        return {
            coupons,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1,
            },
        };
    }

    /**
     * Get a single coupon by ID
     */
    async getCouponById(id: number) {
        const coupon = await this.prisma.discountCoupon.findUnique({
            where: { id },
            include: couponInclude,
        });

        if (!coupon) {
            throw new AppError("Coupon not found.", 404);
        }

        return coupon;
    }

    /**
     * Update an existing coupon
     */
    async updateCoupon(id: number, data: UpdateCouponInput) {
        const existing = await this.prisma.discountCoupon.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new AppError("Coupon not found.", 404);
        }

        if (data.couponCode && data.couponCode !== existing.couponCode) {
            const dupCode = await this.prisma.discountCoupon.findUnique({
                where: { couponCode: data.couponCode },
            });
            if (dupCode) {
                throw new AppError(`Coupon code "${data.couponCode}" already exists.`, 409);
            }
        }

        if (data.title && data.title !== existing.title) {
            const dupTitle = await this.prisma.discountCoupon.findUnique({
                where: { title: data.title },
            });
            if (dupTitle) {
                throw new AppError(`Coupon title "${data.title}" already exists.`, 409);
            }
        }

        const mergedValidFrom = data.validFrom ?? existing.validFrom;
        const mergedValidUntil = data.validUntil ?? existing.validUntil;
        if (mergedValidUntil <= mergedValidFrom) {
            throw new AppError("Valid until date must be after valid from date.", 400);
        }

        const mergedDiscountType = data.discountType ?? existing.discountType;
        const mergedDiscountAmount = data.discountAmount ?? existing.discountAmount;
        if (mergedDiscountType === "PERCENTAGE" && mergedDiscountAmount > 100) {
            throw new AppError("Percentage discount cannot exceed 100%.", 400);
        }

        const mergedApplicableToAll = data.isApplicableToAll ?? existing.isApplicableToAll;
        const shouldUpdatePackages = data.packageIds !== undefined || data.isApplicableToAll !== undefined;
        const uniquePackageIds = mergedApplicableToAll
            ? []
            : Array.from(new Set(data.packageIds ?? []));

        if (shouldUpdatePackages && !mergedApplicableToAll && data.packageIds !== undefined && uniquePackageIds.length > 0) {
            const foundPackages = await this.prisma.allPackages.findMany({
                where: { id: { in: uniquePackageIds } },
                select: { id: true },
            });
            if (foundPackages.length !== uniquePackageIds.length) {
                throw new AppError("One or more selected packages do not exist.", 400);
            }
        }

        return this.prisma.$transaction(async (tx) => {
            if (shouldUpdatePackages && (mergedApplicableToAll || data.packageIds !== undefined)) {
                await tx.couponPackage.deleteMany({ where: { couponId: id } });
            }

            const updateData: Prisma.DiscountCouponUpdateInput = {
                ...(data.couponCode !== undefined && { couponCode: data.couponCode }),
                ...(data.title !== undefined && { title: data.title }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.discountType !== undefined && { discountType: data.discountType }),
                ...(data.discountAmount !== undefined && { discountAmount: data.discountAmount }),
                ...(data.minBookingAmount !== undefined && { minBookingAmount: data.minBookingAmount }),
                ...(data.maxBookingAmount !== undefined && { maxBookingAmount: data.maxBookingAmount }),
                ...(data.validFrom !== undefined && { validFrom: data.validFrom }),
                ...(data.validUntil !== undefined && { validUntil: data.validUntil }),
                ...(data.redemptionLimit !== undefined && { redemptionLimit: data.redemptionLimit }),
                ...(data.usageLimit !== undefined && { usageLimit: data.usageLimit }),
                ...(data.isApplicableToAll !== undefined && { isApplicableToAll: data.isApplicableToAll }),
                ...(data.isActive !== undefined && { isActive: data.isActive }),
                ...(uniquePackageIds.length > 0 && !mergedApplicableToAll
                    ? {
                        applicablePackages: {
                            create: uniquePackageIds.map((packageId) => ({ packageId })),
                        },
                    }
                    : {}),
            };

            return tx.discountCoupon.update({
                where: { id },
                data: updateData,
                include: couponInclude,
            });
        });
    }

    /**
     * Delete a coupon by ID
     */
    async deleteCoupon(id: number) {
        const existing = await this.prisma.discountCoupon.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new AppError("Coupon not found.", 404);
        }

        await this.prisma.discountCoupon.delete({ where: { id } });
        return { id, couponCode: existing.couponCode };
    }

    /**
     * Validate a coupon code for a booking amount and optional package
     */
    async validateCoupon(data: ValidateCouponInput) {
        const coupon = await this.prisma.discountCoupon.findUnique({
            where: { couponCode: data.couponCode },
            include: couponInclude,
        });

        if (!coupon || !coupon.isActive) {
            throw new AppError("Invalid or inactive coupon code.", 400);
        }

        const now = new Date();
        if (now < coupon.validFrom) {
            throw new AppError("This coupon is not active yet.", 400);
        }
        if (now > coupon.validUntil) {
            throw new AppError("This coupon has expired.", 400);
        }

        if (coupon.redemptionLimit > 0 && coupon.usageLimit >= coupon.redemptionLimit) {
            throw new AppError("This coupon has reached its redemption limit.", 400);
        }

        if (data.bookingAmount < coupon.minBookingAmount) {
            throw new AppError(
                `Minimum booking amount of ₹${coupon.minBookingAmount.toLocaleString("en-IN")} is required for this coupon.`,
                400
            );
        }

        if (!coupon.isApplicableToAll && data.packageId !== undefined) {
            const isAllowed = coupon.applicablePackages.some((ap) => ap.packageId === data.packageId);
            if (!isAllowed) {
                throw new AppError("This coupon is not applicable to the selected package.", 400);
            }
        }

        let discountAmount = 0;
        if (coupon.discountType === "PERCENTAGE") {
            discountAmount = Math.round((data.bookingAmount * coupon.discountAmount) / 100);
            if (coupon.maxBookingAmount > 0) {
                discountAmount = Math.min(discountAmount, coupon.maxBookingAmount);
            }
        } else {
            discountAmount = coupon.discountAmount;
        }

        discountAmount = Math.min(discountAmount, data.bookingAmount);
        const finalAmount = Math.max(0, data.bookingAmount - discountAmount);

        return {
            coupon,
            discountAmount,
            finalAmount,
        };
    }
}

export const discountService = new DiscountService();