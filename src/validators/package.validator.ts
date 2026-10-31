import { z } from "zod";

export const createPackageSchema = z
  .object({
    packageName: z.string().trim().min(1, "Package name is required").max(255),
    totalDays: z.coerce.number().int().min(1, "Total days must be at least 1"),
    totalNights: z.coerce.number().int().min(0, "Total nights must be 0 or more"),
    fromPlace: z.string().trim().min(1, "Starting location is required").max(500),
    toPlace: z.string().trim().min(1, "Destination is required").max(500),
    departureTime: z.coerce.date({ message: "Invalid departure date/time" }),
    arrivalTime: z.coerce.date({ message: "Invalid arrival date/time" }),
    totalDuration: z.string().trim().min(1, "Total duration is required").max(255),
    includedInPackage: z.string().trim().min(1, "Included in package details is required"),
    packageDescription: z.string().trim().min(1, "Package description is required"),
    activities: z.string().trim().min(1, "Activities detail is required"),
    packageHighlights: z.string().trim().min(1, "Package highlights is required"),
    itenary: z.string().trim().min(1, "Itinerary details are required"),
    inclusions: z.string().trim().min(1, "Inclusions detail is required"),
    exclusions: z.string().trim().min(1, "Exclusions detail is required"),
    price: z.coerce.number().int().min(0, "Price must be a positive number"),
    ratings: z.coerce.number().min(0).max(5).optional().default(0),
    importantDetails: z.string().trim().min(1, "Important details are required"),
    totalSeats: z.coerce.number().int().min(1, "Total seats must be at least 1"),
    availableSeats: z.coerce.number().int().min(0).optional(),
    occupiedSeats: z.coerce.number().int().min(0).optional().default(0),
    packageVideo: z.string().trim().max(500).optional().default(""),
    category: z.string().trim().max(30).optional().default("STANDARD"),
    isLastMinute: z.coerce.boolean().optional().default(false),
    isLuxury: z.coerce.boolean().optional().default(false),
    isActive: z.coerce.boolean().optional().default(true),
  })
  .transform((data) => {
    const availableSeats =
      data.availableSeats !== undefined
        ? data.availableSeats
        : Math.max(0, data.totalSeats - data.occupiedSeats);
    return {
      ...data,
      availableSeats,
    };
  });

export const updatePackageSchema = z.object({
  packageName: z.string().trim().min(1).max(255).optional(),
  totalDays: z.coerce.number().int().min(1).optional(),
  totalNights: z.coerce.number().int().min(0).optional(),
  fromPlace: z.string().trim().min(1).max(500).optional(),
  toPlace: z.string().trim().min(1).max(500).optional(),
  departureTime: z.coerce.date().optional(),
  arrivalTime: z.coerce.date().optional(),
  totalDuration: z.string().trim().min(1).max(255).optional(),
  includedInPackage: z.string().trim().min(1).optional(),
  packageDescription: z.string().trim().min(1).optional(),
  activities: z.string().trim().min(1).optional(),
  packageHighlights: z.string().trim().min(1).optional(),
  itenary: z.string().trim().min(1).optional(),
  inclusions: z.string().trim().min(1).optional(),
  exclusions: z.string().trim().min(1).optional(),
  price: z.coerce.number().int().min(0).optional(),
  ratings: z.coerce.number().min(0).max(5).optional(),
  importantDetails: z.string().trim().min(1).optional(),
  totalSeats: z.coerce.number().int().min(1).optional(),
  availableSeats: z.coerce.number().int().min(0).optional(),
  occupiedSeats: z.coerce.number().int().min(0).optional(),
  packageVideo: z.string().trim().max(500).optional(),
  category: z.string().trim().max(30).optional(),
  isLastMinute: z.coerce.boolean().optional(),
  isLuxury: z.coerce.boolean().optional(),
  isActive: z.coerce.boolean().optional(),
});

export const packageIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid package ID"),
});

export const packageQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  isLastMinute: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return val;
    }, z.boolean().optional()),
  isLuxury: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return val;
    }, z.boolean().optional()),
  isActive: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return val;
    }, z.boolean().optional()),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export interface PackageQuery {
  search?: string | undefined;
  category?: string | undefined;
  isLastMinute?: boolean | undefined;
  isLuxury?: boolean | undefined;
  isActive?: boolean | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
export type PackageIdParam = z.infer<typeof packageIdParamSchema>;
