import { z } from "zod";

const booleanQueryPreprocess = z.preprocess((val) => {
  if (val === "true" || val === true) return true;
  if (val === "false" || val === false) return false;
  return undefined;
}, z.boolean().optional());

export const createCouponSchema = z
  .object({
    couponCode: z
      .string()
      .trim()
      .min(1, "Coupon code is required")
      .max(200, "Coupon code cannot exceed 200 characters")
      .transform((val) => val.toUpperCase())
      .refine((val) => /^[A-Z0-9_-]+$/.test(val), {
        message: "Coupon code can only contain letters, numbers, hyphens, and underscores",
      }),
    title: z.string().trim().min(1, "Title is required").max(250, "Title cannot exceed 250 characters"),
    description: z.string().trim().optional().default(""),
    discountType: z.enum(["PERCENTAGE", "FIXED"]).optional().default("PERCENTAGE"),
    discountAmount: z.coerce.number().int().positive("Discount amount must be greater than 0"),
    minBookingAmount: z.coerce.number().int().min(0, "Minimum booking amount cannot be negative").optional().default(0),
    maxBookingAmount: z.coerce.number().int().min(0, "Maximum discount/booking cap cannot be negative").optional().default(0),
    validFrom: z.coerce.date({ message: "Invalid validFrom date" }),
    validUntil: z.coerce.date({ message: "Invalid validUntil date" }),
    redemptionLimit: z.coerce.number().int().min(0, "Redemption limit cannot be negative").optional().default(0),
    usageLimit: z.coerce.number().int().min(0, "Usage limit cannot be negative").optional().default(0),
    isApplicableToAll: z.coerce.boolean().optional().default(true),
    isActive: z.coerce.boolean().optional().default(true),
    packageIds: z.array(z.coerce.number().int().positive("Invalid package ID")).optional().default([]),
  })
  .refine((data) => data.validUntil > data.validFrom, {
    message: "Valid until date must be after valid from date",
    path: ["validUntil"],
  })
  .refine((data) => data.discountType !== "PERCENTAGE" || data.discountAmount <= 100, {
    message: "Percentage discount cannot exceed 100%",
    path: ["discountAmount"],
  })
  .refine((data) => data.isApplicableToAll || data.packageIds.length > 0, {
    message: "At least one package must be selected when coupon is not applicable to all packages",
    path: ["packageIds"],
  });

export const updateCouponSchema = z
  .object({
    couponCode: z
      .string()
      .trim()
      .min(1, "Coupon code cannot be empty")
      .max(200)
      .transform((val) => val.toUpperCase())
      .refine((val) => /^[A-Z0-9_-]+$/.test(val), {
        message: "Coupon code can only contain letters, numbers, hyphens, and underscores",
      })
      .optional(),
    title: z.string().trim().min(1).max(250).optional(),
    description: z.string().trim().optional(),
    discountType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
    discountAmount: z.coerce.number().int().positive("Discount amount must be greater than 0").optional(),
    minBookingAmount: z.coerce.number().int().min(0).optional(),
    maxBookingAmount: z.coerce.number().int().min(0).optional(),
    validFrom: z.coerce.date({ message: "Invalid validFrom date" }).optional(),
    validUntil: z.coerce.date({ message: "Invalid validUntil date" }).optional(),
    redemptionLimit: z.coerce.number().int().min(0).optional(),
    usageLimit: z.coerce.number().int().min(0).optional(),
    isApplicableToAll: z.coerce.boolean().optional(),
    isActive: z.coerce.boolean().optional(),
    packageIds: z.array(z.coerce.number().int().positive("Invalid package ID")).optional(),
  })
  .refine(
    (data) => {
      if (data.validFrom && data.validUntil) {
        return data.validUntil > data.validFrom;
      }
      return true;
    },
    {
      message: "Valid until date must be after valid from date",
      path: ["validUntil"],
    }
  )
  .refine(
    (data) => {
      if (data.discountType === "PERCENTAGE" && data.discountAmount !== undefined) {
        return data.discountAmount <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["discountAmount"],
    }
  );

export const couponIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid coupon ID"),
});

export const validateCouponSchema = z.object({
  couponCode: z
    .string()
    .trim()
    .min(1, "Coupon code is required")
    .max(200)
    .transform((val) => val.toUpperCase()),
  bookingAmount: z.coerce.number().min(0, "Booking amount cannot be negative"),
  packageId: z.coerce.number().int().positive("Invalid package ID").optional(),
});

export const couponQuerySchema = z.object({
  discountType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
  isActive: booleanQueryPreprocess,
  isApplicableToAll: booleanQueryPreprocess,
  search: z.string().trim().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export interface CouponQuery {
  discountType?: "PERCENTAGE" | "FIXED" | undefined;
  isActive?: boolean | undefined;
  isApplicableToAll?: boolean | undefined;
  search?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type CouponIdParam = z.infer<typeof couponIdParamSchema>;
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
export type CouponQueryInput = z.infer<typeof couponQuerySchema>;
