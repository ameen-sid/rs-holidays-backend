import { z } from "zod";

export const createPackageSchema = z
  .object({
    packageName: z.string().trim().min(1, "Package name is required").max(255),
    state: z.string().trim().min(1, "State is required").max(150),
    country: z.string().trim().max(150).optional().default("India"),
    fromPlace: z.string().trim().min(1, "Starting location is required").max(255),
    toPlace: z.string().trim().min(1, "Destination is required").max(255),
    totalDays: z.coerce.number().int().min(1, "Total days must be at least 1"),
    totalNights: z.coerce.number().int().min(0, "Total nights must be 0 or more"),
    activities: z.string().trim().min(1, "Activities detail is required"),
    ratings: z.coerce.number().min(0).max(5).optional().default(0),
    // Support both prices and price
    prices: z.coerce.number().int().min(0, "Price must be a positive number").optional(),
    price: z.coerce.number().int().min(0).optional(),
    overview: z.string().trim().min(1, "Overview is required"),
    // Support itenaries and itenary
    itenaries: z.string().trim().optional(),
    itenary: z.string().trim().optional(),
    inclusions: z.string().trim().min(1, "Inclusions detail is required"),
    exclusions: z.string().trim().min(1, "Exclusions detail is required"),
    otherInfo: z.string().trim().optional().nullable(),
    // Support both importantDetails and ImportantDetails
    importantDetails: z.string().trim().optional(),
    ImportantDetails: z.string().trim().optional(),
    // Category booleans (support both isLuxury and isluxury)
    isLuxury: z.coerce.boolean().optional(),
    isluxury: z.coerce.boolean().optional(),
    isDomestic: z.coerce.boolean().optional().default(true),
    isDevine: z.coerce.boolean().optional().default(false),
    isRomantic: z.coerce.boolean().optional().default(false),
    isHeritage: z.coerce.boolean().optional().default(false),
    // Video & Images (support video/packageVideo and images array or JSON string)
    video: z.string().trim().max(500).optional().nullable(),
    packageVideo: z.string().trim().max(500).optional().nullable(),
    images: z.union([z.array(z.string().trim()), z.string()]).optional().nullable(),
    isActive: z.coerce.boolean().optional().default(true),
  })
  .transform((data) => {
    const finalPrice = data.prices !== undefined ? data.prices : (data.price !== undefined ? data.price : 0);
    const finalItenaries = data.itenaries || data.itenary || "";
    const finalImportantDetails = data.importantDetails || data.ImportantDetails || "";
    const finalIsLuxury = data.isLuxury !== undefined ? data.isLuxury : (data.isluxury !== undefined ? data.isluxury : false);
    const finalVideo = data.video || data.packageVideo || null;
    const finalImages = Array.isArray(data.images)
      ? JSON.stringify(data.images.filter(Boolean))
      : typeof data.images === "string" && data.images.trim()
        ? data.images.trim()
        : null;

    if (!finalItenaries) {
      throw new Error("Itinerary details are required");
    }
    if (!finalImportantDetails) {
      throw new Error("Important details are required");
    }

    return {
      packageName: data.packageName,
      state: data.state,
      country: data.country || "India",
      fromPlace: data.fromPlace,
      toPlace: data.toPlace,
      totalDays: data.totalDays,
      totalNights: data.totalNights,
      activities: data.activities,
      ratings: data.ratings,
      prices: finalPrice,
      overview: data.overview,
      itenaries: finalItenaries,
      inclusions: data.inclusions,
      exclusions: data.exclusions,
      otherInfo: data.otherInfo ?? null,
      importantDetails: finalImportantDetails,
      isLuxury: finalIsLuxury,
      isDomestic: data.isDomestic,
      isDevine: data.isDevine,
      isRomantic: data.isRomantic,
      isHeritage: data.isHeritage,
      video: finalVideo,
      images: finalImages,
      isActive: data.isActive,
    };
  });

export const updatePackageSchema = z
  .object({
    packageName: z.string().trim().min(1).max(255).optional(),
    state: z.string().trim().min(1).max(150).optional(),
    country: z.string().trim().max(150).optional(),
    fromPlace: z.string().trim().min(1).max(255).optional(),
    toPlace: z.string().trim().min(1).max(255).optional(),
    totalDays: z.coerce.number().int().min(1).optional(),
    totalNights: z.coerce.number().int().min(0).optional(),
    activities: z.string().trim().min(1).optional(),
    ratings: z.coerce.number().min(0).max(5).optional(),
    prices: z.coerce.number().int().min(0).optional(),
    price: z.coerce.number().int().min(0).optional(),
    overview: z.string().trim().min(1).optional(),
    itenaries: z.string().trim().optional(),
    itenary: z.string().trim().optional(),
    inclusions: z.string().trim().min(1).optional(),
    exclusions: z.string().trim().min(1).optional(),
    otherInfo: z.string().trim().optional().nullable(),
    importantDetails: z.string().trim().optional(),
    ImportantDetails: z.string().trim().optional(),
    isLuxury: z.coerce.boolean().optional(),
    isluxury: z.coerce.boolean().optional(),
    isDomestic: z.coerce.boolean().optional(),
    isDevine: z.coerce.boolean().optional(),
    isRomantic: z.coerce.boolean().optional(),
    isHeritage: z.coerce.boolean().optional(),
    video: z.string().trim().max(500).optional().nullable(),
    packageVideo: z.string().trim().max(500).optional().nullable(),
    images: z.union([z.array(z.string().trim()), z.string()]).optional().nullable(),
    isActive: z.coerce.boolean().optional(),
  })
  .transform((data) => {
    const res: Record<string, any> = { ...data };

    if (data.price !== undefined && data.prices === undefined) {
      res.prices = data.price;
      delete res.price;
    }
    if (data.itenary !== undefined && data.itenaries === undefined) {
      res.itenaries = data.itenary;
      delete res.itenary;
    }
    if (data.ImportantDetails !== undefined && data.importantDetails === undefined) {
      res.importantDetails = data.ImportantDetails;
      delete res.ImportantDetails;
    }
    if (data.isluxury !== undefined && data.isLuxury === undefined) {
      res.isLuxury = data.isluxury;
      delete res.isluxury;
    }
    if (data.packageVideo !== undefined && data.video === undefined) {
      res.video = data.packageVideo;
      delete res.packageVideo;
    }
    if (Array.isArray(data.images)) {
      res.images = JSON.stringify(data.images.filter(Boolean));
    }

    return res;
  });

export const packageIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid package ID"),
});

export const packageQuerySchema = z.object({
  search: z.string().trim().optional(),
  state: z.string().trim().optional(),
  country: z.string().trim().optional(),
  fromPlace: z.string().trim().optional(),
  toPlace: z.string().trim().optional(),
  isLuxury: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isDomestic: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isDevine: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isRomantic: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isHeritage: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isLastMinute: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  isActive: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return undefined;
    }, z.boolean().optional()),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export interface PackageQuery {
  search?: string | undefined;
  state?: string | undefined;
  country?: string | undefined;
  fromPlace?: string | undefined;
  toPlace?: string | undefined;
  isLuxury?: boolean | undefined;
  isDomestic?: boolean | undefined;
  isDevine?: boolean | undefined;
  isRomantic?: boolean | undefined;
  isHeritage?: boolean | undefined;
  isLastMinute?: boolean | undefined;
  isActive?: boolean | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
export type PackageIdParam = z.infer<typeof packageIdParamSchema>;
