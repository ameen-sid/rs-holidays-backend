import { Router } from "express";
import {
  createBlog,
  getAllBlogs,
  getBlogByIdOrSlug,
  updateBlog,
  deleteBlog,
} from "../controllers/blog.controller";

const router = Router();

router.post("/", createBlog);
router.get("/", getAllBlogs);
router.get("/:idOrSlug", getBlogByIdOrSlug);
router.put("/:id", updateBlog);
router.delete("/:id", deleteBlog);

export default router;

