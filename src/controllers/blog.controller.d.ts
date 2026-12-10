import { Request, Response, NextFunction } from "express";
import { BlogService } from "../services/blog.service";
export declare class BlogController {
    private readonly blogService;
    constructor(blogService?: BlogService);
    /**
     * POST /api/blogs
     */
    createBlog: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/blogs
     */
    getAllBlogs: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * GET /api/blogs/:idOrSlug
     */
    getBlogByIdOrSlug: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * PUT /api/blogs/:id
     */
    updateBlog: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    /**
     * DELETE /api/blogs/:id
     */
    deleteBlog: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    private handleError;
}
export declare const blogController: BlogController;
export declare const createBlog: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getAllBlogs: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getBlogByIdOrSlug: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const updateBlog: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteBlog: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export default blogController;
//# sourceMappingURL=blog.controller.d.ts.map