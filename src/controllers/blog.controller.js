"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBlog = exports.updateBlog = exports.getBlogByIdOrSlug = exports.getAllBlogs = exports.createBlog = exports.blogController = exports.BlogController = void 0;
const zod_1 = require("zod");
const blog_service_1 = require("../services/blog.service");
const blog_validator_1 = require("../validators/blog.validator");
const app_error_1 = require("../utils/helpers/app-error");
class BlogController {
    blogService;
    constructor(blogService = blog_service_1.blogService) {
        this.blogService = blogService;
    }
    /**
     * POST /api/blogs
     */
    createBlog = async (req, res, next) => {
        try {
            const validatedData = blog_validator_1.createBlogSchema.parse(req.body);
            const blog = await this.blogService.createBlog(validatedData);
            res.status(201).json({
                success: true,
                message: "Blog post created successfully",
                data: blog,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/blogs
     */
    getAllBlogs = async (req, res, next) => {
        try {
            const validatedQuery = blog_validator_1.blogQuerySchema.parse(req.query);
            const result = await this.blogService.getAllBlogs(validatedQuery);
            res.status(200).json({
                success: true,
                data: result.blogs,
                pagination: result.pagination,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * GET /api/blogs/:idOrSlug
     */
    getBlogByIdOrSlug = async (req, res, next) => {
        try {
            const idOrSlug = req.params.idOrSlug;
            if (!idOrSlug) {
                throw new app_error_1.AppError("Blog ID or slug is required", 400);
            }
            const blog = await this.blogService.getBlogByIdOrSlug(idOrSlug);
            res.status(200).json({
                success: true,
                data: blog,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * PUT /api/blogs/:id
     */
    updateBlog = async (req, res, next) => {
        try {
            const { id } = blog_validator_1.blogIdParamSchema.parse(req.params);
            const validatedData = blog_validator_1.updateBlogSchema.parse(req.body);
            const updatedBlog = await this.blogService.updateBlog(id, validatedData);
            res.status(200).json({
                success: true,
                message: "Blog post updated successfully",
                data: updatedBlog,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    /**
     * DELETE /api/blogs/:id
     */
    deleteBlog = async (req, res, next) => {
        try {
            const { id } = blog_validator_1.blogIdParamSchema.parse(req.params);
            const result = await this.blogService.deleteBlog(id);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    };
    handleError(error, res, next) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({
                success: false,
                message: "Validation error",
                errors: error.issues,
            });
            return;
        }
        if (error instanceof app_error_1.AppError) {
            res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
            return;
        }
        next(error);
    }
}
exports.BlogController = BlogController;
exports.blogController = new BlogController();
exports.createBlog = exports.blogController.createBlog;
exports.getAllBlogs = exports.blogController.getAllBlogs;
exports.getBlogByIdOrSlug = exports.blogController.getBlogByIdOrSlug;
exports.updateBlog = exports.blogController.updateBlog;
exports.deleteBlog = exports.blogController.deleteBlog;
exports.default = exports.blogController;
//# sourceMappingURL=blog.controller.js.map