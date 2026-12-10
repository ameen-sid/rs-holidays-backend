"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blogQuerySchema = exports.blogIdParamSchema = exports.updateBlogSchema = exports.createBlogSchema = void 0;
const zod_1 = require("zod");
function generateSlug(title) {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
exports.createBlogSchema = zod_1.z
    .object({
    title: zod_1.z.string().trim().min(1, "Title is required").max(200),
    slug: zod_1.z.string().trim().max(250).optional(),
    description: zod_1.z.string().trim().min(1, "Description is required"),
    image: zod_1.z.string().trim().max(500).optional().nullable(),
    images: zod_1.z.string().trim().optional().nullable(), // JSON array of extra image URLs
    category: zod_1.z.string().trim().min(1, "Category is required").max(100),
    destination: zod_1.z.string().trim().max(150).optional().nullable(),
    author: zod_1.z.string().trim().min(1, "Author name is required").max(150),
    tags: zod_1.z.string().trim().optional().nullable(),
    status: zod_1.z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional().default("DRAFT"),
    featured: zod_1.z.coerce.boolean().optional().default(false),
    views: zod_1.z.coerce.number().int().min(0).optional().default(0),
    metaTitle: zod_1.z.string().trim().max(200).optional().nullable(),
    metaDesc: zod_1.z.string().trim().max(500).optional().nullable(),
    publishedAt: zod_1.z.coerce.date().optional().nullable(),
})
    .transform((data) => ({
    ...data,
    slug: data.slug && data.slug.trim().length > 0 ? generateSlug(data.slug) : generateSlug(data.title),
    publishedAt: data.status === "PUBLISHED" && !data.publishedAt ? new Date() : data.publishedAt,
}));
exports.updateBlogSchema = zod_1.z.object({
    title: zod_1.z.string().trim().min(1).max(200).optional(),
    slug: zod_1.z.string().trim().max(250).optional(),
    description: zod_1.z.string().trim().min(1).optional(),
    image: zod_1.z.string().trim().max(500).optional().nullable(),
    images: zod_1.z.string().trim().optional().nullable(), // JSON array of extra image URLs
    category: zod_1.z.string().trim().min(1).max(100).optional(),
    destination: zod_1.z.string().trim().max(150).optional().nullable(),
    author: zod_1.z.string().trim().min(1).max(150).optional(),
    tags: zod_1.z.string().trim().optional().nullable(),
    status: zod_1.z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
    featured: zod_1.z.coerce.boolean().optional(),
    views: zod_1.z.coerce.number().int().min(0).optional(),
    metaTitle: zod_1.z.string().trim().max(200).optional().nullable(),
    metaDesc: zod_1.z.string().trim().max(500).optional().nullable(),
    publishedAt: zod_1.z.coerce.date().optional().nullable(),
});
exports.blogIdParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive("Invalid blog ID"),
});
exports.blogQuerySchema = zod_1.z.object({
    search: zod_1.z.string().trim().optional(),
    category: zod_1.z.string().trim().optional(),
    destination: zod_1.z.string().trim().optional(),
    status: zod_1.z.string().trim().optional(),
    featured: zod_1.z
        .preprocess((val) => {
        if (val === "true" || val === true)
            return true;
        if (val === "false" || val === false)
            return false;
        return val;
    }, zod_1.z.boolean().optional()),
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(10),
});
//# sourceMappingURL=blog.validator.js.map