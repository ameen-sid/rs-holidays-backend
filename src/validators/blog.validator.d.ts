import { z } from "zod";
export declare const createBlogSchema: z.ZodPipe<z.ZodObject<{
    title: z.ZodString;
    slug: z.ZodOptional<z.ZodString>;
    description: z.ZodString;
    image: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    images: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    category: z.ZodString;
    destination: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    author: z.ZodString;
    tags: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        ARCHIVED: "ARCHIVED";
        DRAFT: "DRAFT";
        PUBLISHED: "PUBLISHED";
    }>>>;
    featured: z.ZodDefault<z.ZodOptional<z.ZodCoercedBoolean<unknown>>>;
    views: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    metaTitle: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metaDesc: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    publishedAt: z.ZodNullable<z.ZodOptional<z.ZodCoercedDate<unknown>>>;
}, z.core.$strip>, z.ZodTransform<{
    title: string;
    description: string;
    image?: string | null | undefined;
    images?: string | null | undefined;
    category: string;
    destination?: string | null | undefined;
    author: string;
    tags?: string | null | undefined;
    status: "ARCHIVED" | "DRAFT" | "PUBLISHED";
    featured: boolean;
    views: number;
    metaTitle?: string | null | undefined;
    metaDesc?: string | null | undefined;
    slug: string;
    publishedAt: Date | null | undefined;
}, {
    title: string;
    slug?: string | undefined;
    description: string;
    image?: string | null | undefined;
    images?: string | null | undefined;
    category: string;
    destination?: string | null | undefined;
    author: string;
    tags?: string | null | undefined;
    status: "ARCHIVED" | "DRAFT" | "PUBLISHED";
    featured: boolean;
    views: number;
    metaTitle?: string | null | undefined;
    metaDesc?: string | null | undefined;
    publishedAt?: Date | null | undefined;
}>>;
export declare const updateBlogSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    slug: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    image: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    images: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    category: z.ZodOptional<z.ZodString>;
    destination: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    author: z.ZodOptional<z.ZodString>;
    tags: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    status: z.ZodOptional<z.ZodEnum<{
        ARCHIVED: "ARCHIVED";
        DRAFT: "DRAFT";
        PUBLISHED: "PUBLISHED";
    }>>;
    featured: z.ZodOptional<z.ZodCoercedBoolean<unknown>>;
    views: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    metaTitle: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metaDesc: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    publishedAt: z.ZodNullable<z.ZodOptional<z.ZodCoercedDate<unknown>>>;
}, z.core.$strip>;
export declare const blogIdParamSchema: z.ZodObject<{
    id: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>;
export declare const blogQuerySchema: z.ZodObject<{
    search: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    destination: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodString>;
    featured: z.ZodPreprocess<z.ZodOptional<z.ZodBoolean>, unknown>;
    page: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
}, z.core.$strip>;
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
//# sourceMappingURL=blog.validator.d.ts.map