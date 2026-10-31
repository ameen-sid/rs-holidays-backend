import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { BlogService, blogService as defaultBlogService } from "../services/blog.service";
import {
  createBlogSchema,
  updateBlogSchema,
  blogIdParamSchema,
  blogQuerySchema,
} from "../validators/blog.validator";
import { AppError } from "../utils/helpers/app-error";

export class BlogController {
  constructor(private readonly blogService: BlogService = defaultBlogService) {}

  /**
   * POST /api/blogs
   */
  createBlog = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = createBlogSchema.parse(req.body);
      const blog = await this.blogService.createBlog(validatedData);

      res.status(201).json({
        success: true,
        message: "Blog post created successfully",
        data: blog,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/blogs
   */
  getAllBlogs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedQuery = blogQuerySchema.parse(req.query);
      const result = await this.blogService.getAllBlogs(validatedQuery);

      res.status(200).json({
        success: true,
        data: result.blogs,
        pagination: result.pagination,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * GET /api/blogs/:idOrSlug
   */
  getBlogByIdOrSlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const idOrSlug = req.params.idOrSlug as string;
      if (!idOrSlug) {
        throw new AppError("Blog ID or slug is required", 400);
      }
      const blog = await this.blogService.getBlogByIdOrSlug(idOrSlug);

      res.status(200).json({
        success: true,
        data: blog,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * PUT /api/blogs/:id
   */
  updateBlog = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = blogIdParamSchema.parse(req.params);
      const validatedData = updateBlogSchema.parse(req.body);
      const updatedBlog = await this.blogService.updateBlog(id, validatedData);

      res.status(200).json({
        success: true,
        message: "Blog post updated successfully",
        data: updatedBlog,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  /**
   * DELETE /api/blogs/:id
   */
  deleteBlog = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = blogIdParamSchema.parse(req.params);
      const result = await this.blogService.deleteBlog(id);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      this.handleError(error, res, next);
    }
  };

  private handleError(error: any, res: Response, next: NextFunction): void {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.issues,
      });
      return;
    }

    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
}

export const blogController = new BlogController();
export const createBlog = blogController.createBlog;
export const getAllBlogs = blogController.getAllBlogs;
export const getBlogByIdOrSlug = blogController.getBlogByIdOrSlug;
export const updateBlog = blogController.updateBlog;
export const deleteBlog = blogController.deleteBlog;
export default blogController;
