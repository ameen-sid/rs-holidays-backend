import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { config } from "../configs";

const router = Router();

// Ensure uploads directory exists
const uploadDir = path.resolve(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer disk storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${sanitizedBase || "image"}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter,
});

function getFileUrl(filename: string): string {
  const backendBase = config.BACKEND_URL.replace(/\/+$/, "");
  return `${backendBase}/uploads/${filename}`;
}

// Single image upload
router.post(
  "/single",
  upload.single("image"),
  (req: Request, res: Response): void => {
    if (!req.file) {
      res.status(400).json({ success: false, message: "No image file provided" });
      return;
    }
    const url = getFileUrl(req.file.filename);
    res.status(200).json({
      success: true,
      message: "Image uploaded successfully",
      url,
      filename: req.file.filename,
    });
  }
);

// Multiple image upload (for galleries)
router.post(
  "/multiple",
  upload.array("images", 30),
  (req: Request, res: Response): void => {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      res.status(400).json({ success: false, message: "No image files provided" });
      return;
    }
    const urls = files.map((file) => getFileUrl(file.filename));
    res.status(200).json({
      success: true,
      message: `${files.length} images uploaded successfully`,
      urls,
      files: files.map((f) => ({ filename: f.filename, url: getFileUrl(f.filename) })),
    });
  }
);

// Fallback: accept single or multiple under "file" or "files"
router.post(
  "/",
  upload.any(),
  (req: Request, res: Response): void => {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      res.status(400).json({ success: false, message: "No files uploaded" });
      return;
    }
    const urls = files.map((f) => getFileUrl(f.filename));
    res.status(200).json({
      success: true,
      url: urls[0],
      urls,
    });
  }
);

export default router;

