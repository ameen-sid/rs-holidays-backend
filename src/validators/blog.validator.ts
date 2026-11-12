import { z } from "zod";

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const createBlogSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    slug: z.string().trim().max(250).optional(),
    description: z.string().trim().min(1, "Description is required"),
    image: z.string().trim().max(500).optional().nullable(),
    images: z.string().trim().optional().nullable(), // JSON array of extra image URLs
    category: z.string().trim().min(1, "Category is required").max(100),
    destination: z.string().trim().max(150).optional().nullable(),
    author: z.string().trim().min(1, "Author name is required").max(150),
    tags: z.string().trim().optional().nullable(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional().default("DRAFT"),
    featured: z.coerce.boolean().optional().default(false),
    views: z.coerce.number().int().min(0).optional().default(0),
    metaTitle: z.string().trim().max(200).optional().nullable(),
    metaDesc: z.string().trim().max(500).optional().nullable(),
    publishedAt: z.coerce.date().optional().nullable(),
  })
  .transform((data) => ({
    ...data,
    slug: data.slug && data.slug.trim().length > 0 ? generateSlug(data.slug) : generateSlug(data.title),
    publishedAt: data.status === "PUBLISHED" && !data.publishedAt ? new Date() : data.publishedAt,
  }));

export const updateBlogSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().max(250).optional(),
  description: z.string().trim().min(1).optional(),
  image: z.string().trim().max(500).optional().nullable(),
  images: z.string().trim().optional().nullable(), // JSON array of extra image URLs
  category: z.string().trim().min(1).max(100).optional(),
  destination: z.string().trim().max(150).optional().nullable(),
  author: z.string().trim().min(1).max(150).optional(),
  tags: z.string().trim().optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  featured: z.coerce.boolean().optional(),
  views: z.coerce.number().int().min(0).optional(),
  metaTitle: z.string().trim().max(200).optional().nullable(),
  metaDesc: z.string().trim().max(500).optional().nullable(),
  publishedAt: z.coerce.date().optional().nullable(),
});

export const blogIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid blog ID"),
});

export const blogQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  destination: z.string().trim().optional(),
  status: z.string().trim().optional(),
  featured: z
    .preprocess((val) => {
      if (val === "true" || val === true) return true;
      if (val === "false" || val === false) return false;
      return val;
    }, z.boolean().optional()),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
});

export interface BlogQuery {
  search?: string | undefined;
  category?: string | undefined;
  destination?: string | undefined;
  status?: string | undefined;
  featured?: boolean | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export type CreateBlogInput = z.infer<typeof createBlogSchema>;
export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;
