import { PrismaClient } from "@prisma/client";
import { CreateBlogInput, UpdateBlogInput, BlogQuery } from "../validators/blog.validator";
export declare class BlogService {
    private readonly prisma;
    constructor(prisma?: PrismaClient);
    /**
     * Create a new blog post
     */
    createBlog(data: CreateBlogInput): Promise<{
        id: number;
        title: string;
        slug: string;
        description: string;
        image: string | null;
        images: string | null;
        category: string;
        destination: string | null;
        author: string;
        tags: string | null;
        status: string;
        featured: boolean;
        views: number;
        metaTitle: string | null;
        metaDesc: string | null;
        publishedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    /**
     * Get all blogs with optional filtering, search, and pagination
     */
    getAllBlogs(query?: BlogQuery): Promise<{
        blogs: {
            id: number;
            title: string;
            slug: string;
            description: string;
            image: string | null;
            images: string | null;
            category: string;
            destination: string | null;
            author: string;
            tags: string | null;
            status: string;
            featured: boolean;
            views: number;
            metaTitle: string | null;
            metaDesc: string | null;
            publishedAt: Date | null;
            createdAt: Date;
            updatedAt: Date;
        }[];
        pagination: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    /**
     * Get blog by ID or Slug
     */
    getBlogByIdOrSlug(identifier: string | number): Promise<{
        id: number;
        title: string;
        slug: string;
        description: string;
        image: string | null;
        images: string | null;
        category: string;
        destination: string | null;
        author: string;
        tags: string | null;
        status: string;
        featured: boolean;
        views: number;
        metaTitle: string | null;
        metaDesc: string | null;
        publishedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    /**
     * Update a blog post
     */
    updateBlog(id: number, data: UpdateBlogInput): Promise<{
        id: number;
        title: string;
        slug: string;
        description: string;
        image: string | null;
        images: string | null;
        category: string;
        destination: string | null;
        author: string;
        tags: string | null;
        status: string;
        featured: boolean;
        views: number;
        metaTitle: string | null;
        metaDesc: string | null;
        publishedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    /**
     * Delete a blog post
     */
    deleteBlog(id: number): Promise<{
        message: string;
    }>;
}
export declare const blogService: BlogService;
//# sourceMappingURL=blog.service.d.ts.map