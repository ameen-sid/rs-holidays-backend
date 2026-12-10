"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const configs_1 = require("../configs");
const router = (0, express_1.Router)();
// Ensure uploads directory exists
const uploadDir = path_1.default.resolve(process.cwd(), "public", "uploads");
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
// Configure multer disk storage
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname);
        const sanitizedBase = path_1.default
            .basename(file.originalname, ext)
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "");
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        cb(null, `${sanitizedBase || "image"}-${uniqueSuffix}${ext}`);
    },
});
const fileFilter = (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    }
    else {
        cb(new Error("Only image files are allowed"));
    }
};
const upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
    fileFilter,
});
function getFileUrl(filename) {
    const backendBase = configs_1.config.BACKEND_URL.replace(/\/+$/, "");
    return `${backendBase}/uploads/${filename}`;
}
// Single image upload
router.post("/single", upload.single("image"), (req, res) => {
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
});
// Multiple image upload (for galleries)
router.post("/multiple", upload.array("images", 30), (req, res) => {
    const files = req.files;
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
});
// Fallback: accept single or multiple under "file" or "files"
router.post("/", upload.any(), (req, res) => {
    const files = req.files;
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
});
exports.default = router;
//# sourceMappingURL=upload.router.js.map