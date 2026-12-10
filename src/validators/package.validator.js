"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.packageQuerySchema = exports.packageIdParamSchema = exports.updatePackageSchema = exports.createPackageSchema = void 0;
const zod_1 = require("zod");
exports.createPackageSchema = zod_1.z
    .object({
    packageName: zod_1.z.string().trim().min(1, "Package name is required").max(255),
    state: zod_1.z.string().trim().min(1, "State is required").max(150),
    country: zod_1.z.string().trim().max(150).optional().default("India"),
    fromPlace: zod_1.z.string().trim().min(1, "Starting location is required").max(255),
    toPlace: zod_1.z.string().trim().min(1, "Destination is required").max(255),
    totalDays: zod_1.z.coerce.number().int().min(1, "Total days must be at least 1"),
    totalNights: zod_1.z.coerce.number().int().min(0, "Total nights must be 0 or more"),
    activities: zod_1.z.string().trim().min(1, "Activities detail is required"),
    ratings: zod_1.z.coerce.number().min(0).max(5).optional().default(0),
    // Support both prices and price
    prices: zod_1.z.coerce.number().int().min(0, "Price must be a positive number").optional(),
    price: zod_1.z.coerce.number().int().min(0).optional(),
    overview: zod_1.z.string().trim().min(1, "Overview is required"),
    // Support itenaries and itenary
    itenaries: zod_1.z.string().trim().optional(),
    itenary: zod_1.z.string().trim().optional(),
    inclusions: zod_1.z.string().trim().min(1, "Inclusions detail is required"),
    exclusions: zod_1.z.string().trim().min(1, "Exclusions detail is required"),
    otherInfo: zod_1.z.string().trim().optional().nullable(),
    // Support both importantDetails and ImportantDetails
    importantDetails: zod_1.z.string().trim().optional(),
    ImportantDetails: zod_1.z.string().trim().optional(),
    // Category booleans (support both isLuxury and isluxury)
    isLuxury: zod_1.z.coerce.boolean().optional(),
    isluxury: zod_1.z.coerce.boolean().optional(),
    isDomestic: zod_1.z.coerce.boolean().optional().default(true),
    isDevine: zod_1.z.coerce.boolean().optional().default(false),
    isRomantic: zod_1.z.coerce.boolean().optional().default(false),
    isHeritage: zod_1.z.coerce.boolean().optional().default(false),
    // Video (support video and packageVideo)
    video: zod_1.z.string().trim().max(500).optional().nullable(),
    packageVideo: zod_1.z.string().trim().max(500).optional().nullable(),
    isActive: zod_1.z.coerce.boolean().optional().default(true),
})
    .transform((data) => {
    const finalPrice = data.prices !== undefined ? data.prices : (data.price !== undefined ? data.price : 0);
    const finalItenaries = data.itenaries || data.itenary || "";
    const finalImportantDetails = data.importantDetails || data.ImportantDetails || "";
    const finalIsLuxury = data.isLuxury !== undefined ? data.isLuxury : (data.isluxury !== undefined ? data.isluxury : false);
    const finalVideo = data.video || data.packageVideo || null;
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
        isActive: data.isActive,
    };
});
exports.updatePackageSchema = zod_1.z
    .object({
    packageName: zod_1.z.string().trim().min(1).max(255).optional(),
    state: zod_1.z.string().trim().min(1).max(150).optional(),
    country: zod_1.z.string().trim().max(150).optional(),
    fromPlace: zod_1.z.string().trim().min(1).max(255).optional(),
    toPlace: zod_1.z.string().trim().min(1).max(255).optional(),
    totalDays: zod_1.z.coerce.number().int().min(1).optional(),
    totalNights: zod_1.z.coerce.number().int().min(0).optional(),
    activities: zod_1.z.string().trim().min(1).optional(),
    ratings: zod_1.z.coerce.number().min(0).max(5).optional(),
    prices: zod_1.z.coerce.number().int().min(0).optional(),
    price: zod_1.z.coerce.number().int().min(0).optional(),
    overview: zod_1.z.string().trim().min(1).optional(),
    itenaries: zod_1.z.string().trim().optional(),
    itenary: zod_1.z.string().trim().optional(),
    inclusions: zod_1.z.string().trim().min(1).optional(),
    exclusions: zod_1.z.string().trim().min(1).optional(),
    otherInfo: zod_1.z.string().trim().optional().nullable(),
    importantDetails: zod_1.z.string().trim().optional(),
    ImportantDetails: zod_1.z.string().trim().optional(),
    isLuxury: zod_1.z.coerce.boolean().optional(),
    isluxury: zod_1.z.coerce.boolean().optional(),
    isDomestic: zod_1.z.coerce.boolean().optional(),
    isDevine: zod_1.z.coerce.boolean().optional(),
    isRomantic: zod_1.z.coerce.boolean().optional(),
    isHeritage: zod_1.z.coerce.boolean().optional(),
    video: zod_1.z.string().trim().max(500).optional().nullable(),
    packageVideo: zod_1.z.string().trim().max(500).optional().nullable(),
    isActive: zod_1.z.coerce.boolean().optional(),
})
    .transform((data) => {
    const res = { ...data };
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
    return res;
});
exports.packageIdParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive("Invalid package ID"),
});
exports.packageQuerySchema = zod_1.z.object({
    search: zod_1.z.string().trim().optional(),
    state: zod_1.z.string().trim().optional(),
    country: zod_1.z.string().trim().optional(),
    fromPlace: zod_1.z.string().trim().optional(),
    toPlace: zod_1.z.string().trim().optional(),
    isLuxury: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    isDomestic: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    isDevine: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    isRomantic: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    isHeritage: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    isActive: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return undefined;
    }, zod_1.z.boolean().optional()),
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(20),
});
//# sourceMappingURL=package.validator.js.map