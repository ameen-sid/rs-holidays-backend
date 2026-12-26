import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { config } from "../configs";
import { requireAdmin } from "../middlewares/auth.middleware";
import { uploadRateLimiter } from "../middlewares/security.middleware";

const router = Router();

// Ensure uploads directory exists
const uploadDir = path.resolve(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/**
 * Verify file magic bytes match an allowed image format (JPEG, PNG, GIF, WEBP).
 */
function hasValidImageSignature(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, "r");
    const buffer = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return true;
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytesRead >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return true;
    }
    // GIF: GIF87a or GIF89a
    if (
      bytesRead >= 6 &&
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38 &&
      (buffer[4] === 0x37 || buffer[4] === 0x39) &&
      buffer[5] === 0x61
    ) {
      return true;
    }
    // WEBP: RIFF....WEBP
    if (
      bytesRead >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function safeUnlink(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup errors
  }
}

// Configure multer disk storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".jpg";
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${sanitizedBase || "image"}-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, WebP, and GIF image files are allowed."));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter,
});

function getFileUrl(filename: string): string {
  const backendBase = config.BACKEND_URL.replace(/\/+$/, "");
  return `${backendBase}/uploads/${filename}`;
}

function validateUploadedFiles(files: Express.Multer.File[]): boolean {
  for (const file of files) {
    if (!hasValidImageSignature(file.path)) {
      // Remove all files in this batch on invalid signature
      files.forEach((f) => safeUnlink(f.path));
      return false;
    }
  }
  return true;
}

// All upload endpoints strictly require ADMIN authentication and rate limiting
router.use(requireAdmin, uploadRateLimiter);

// Single image upload
router.post(
  "/single",
  upload.single("image"),
  (req: Request, res: Response): void => {
    if (!req.file) {
      res.status(400).json({ success: false, message: "No image file provided" });
      return;
    }
    if (!validateUploadedFiles([req.file])) {
      res.status(400).json({
        success: false,
        message: "Invalid image file signature. Upload rejected.",
      });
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
  upload.array("images", 20),
  (req: Request, res: Response): void => {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      res.status(400).json({ success: false, message: "No image files provided" });
      return;
    }
    if (!validateUploadedFiles(files)) {
      res.status(400).json({
        success: false,
        message: "One or more uploaded files have an invalid image signature.",
      });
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
    if (!validateUploadedFiles(files)) {
      res.status(400).json({
        success: false,
        message: "Invalid image file signature. Upload rejected.",
      });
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
