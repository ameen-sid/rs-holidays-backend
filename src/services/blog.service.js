"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blogService = exports.BlogService = void 0;
const prisma_1 = require("../database/prisma");
const app_error_1 = require("../utils/helpers/app-error");
class BlogService {
    prisma;
    constructor(prisma = prisma_1.prisma) {
        this.prisma = prisma;
    }
    /**
     * Create a new blog post
     */
    async createBlog(data) {
        // Check if slug already exists
        const existing = await this.prisma.blogs.findUnique({
            where: { slug: data.slug },
        });
        let finalSlug = data.slug;
        if (existing) {
            finalSlug = `${data.slug}-${Date.now().toString().slice(-4)}`;
        }
        const blog = await this.prisma.blogs.create({
            data: {
                title: data.title,
                slug: finalSlug,
                description: data.description,
                image: data.image ?? null,
                images: data.images ?? null,
                category: data.category,
                destination: data.destination ?? null,
                author: data.author,
                tags: data.tags ?? null,
                status: data.status,
                featured: data.featured,
                views: data.views,
                metaTitle: data.metaTitle ?? null,
                metaDesc: data.metaDesc ?? null,
                publishedAt: data.publishedAt ?? null,
            },
        });
        return blog;
    }
    /**
     * Get all blogs with optional filtering, search, and pagination
     */
    async getAllBlogs(query) {
        const page = query?.page && query.page > 0 ? query.page : 1;
        const limit = query?.limit && query.limit > 0 ? query.limit : 10;
        const skip = (page - 1) * limit;
        const where = {};
        if (query?.status) {
            where.status = query.status.toUpperCase();
        }
        if (query?.category) {
            where.category = { contains: query.category };
        }
        if (query?.destination) {
            where.destination = { contains: query.destination };
        }
        if (query?.featured !== undefined) {
            where.featured = query.featured;
        }
        if (query?.search && query.search.trim().length > 0) {
            const search = query.search.trim();
            where.OR = [
                { title: { contains: search } },
                { description: { contains: search } },
                { tags: { contains: search } },
                { destination: { contains: search } },
            ];
        }
        const [blogs, total] = await Promise.all([
            this.prisma.blogs.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
            }),
            this.prisma.blogs.count({ where }),
        ]);
        return {
            blogs,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1,
            },
        };
    }
    /**
     * Get blog by ID or Slug
     */
    async getBlogByIdOrSlug(identifier) {
        const isNum = !isNaN(Number(identifier));
        const blog = isNum
            ? await this.prisma.blogs.findUnique({ where: { id: Number(identifier) } })
            : await this.prisma.blogs.findUnique({ where: { slug: String(identifier) } });
        if (!blog) {
            throw new app_error_1.AppError("Blog post not found", 404);
        }
        // Increment views asynchronously
        this.prisma.blogs
            .update({
            where: { id: blog.id },
            data: { views: { increment: 1 } },
        })
            .catch((err) => console.error("Failed to increment views:", err));
        return blog;
    }
    /**
     * Update a blog post
     */
    async updateBlog(id, data) {
        const existing = await this.prisma.blogs.findUnique({
            where: { id },
        });
        if (!existing) {
            throw new app_error_1.AppError("Blog post not found", 404);
        }
        if (data.slug && data.slug !== existing.slug) {
            const duplicate = await this.prisma.blogs.findUnique({
                where: { slug: data.slug },
            });
            if (duplicate && duplicate.id !== id) {
                throw new app_error_1.AppError("A blog with this slug already exists", 409);
            }
        }
        const updateData = {};
        for (const [key, value] of Object.entries(data)) {
            if (value !== undefined) {
                updateData[key] = value;
            }
        }
        // Set publishedAt if status transitioned to PUBLISHED
        if (data.status === "PUBLISHED" && !existing.publishedAt && !data.publishedAt) {
            updateData.publishedAt = new Date();
        }
        const updatedBlog = await this.prisma.blogs.update({
            where: { id },
            data: updateData,
        });
        return updatedBlog;
    }
    /**
     * Delete a blog post
     */
    async deleteBlog(id) {
        const existing = await this.prisma.blogs.findUnique({
            where: { id },
        });
        if (!existing) {
            throw new app_error_1.AppError("Blog post not found", 404);
        }
        await this.prisma.blogs.delete({
            where: { id },
        });
        return { message: "Blog post deleted successfully" };
    }
}
exports.BlogService = BlogService;
exports.blogService = new BlogService();
//# sourceMappingURL=blog.service.js.map