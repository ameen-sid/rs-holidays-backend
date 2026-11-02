import { Router } from "express";
import {
  createBlog,
  getAllBlogs,
  getBlogByIdOrSlug,
  updateBlog,
  deleteBlog,
} from "../controllers/blog.controller";
import { requireAdmin } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", getAllBlogs);
router.get("/:idOrSlug", getBlogByIdOrSlug);

router.post("/", requireAdmin, createBlog);
router.put("/:id", requireAdmin, updateBlog);
router.delete("/:id", requireAdmin, deleteBlog);

export default router;
