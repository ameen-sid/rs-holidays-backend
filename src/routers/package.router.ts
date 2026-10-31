import { Router } from "express";
import {
  createPackage,
  getAllPackages,
  getLuxuryPackages,
  getLastMinutePackages,
  getPackageById,
  updatePackage,
  deletePackage,
} from "../controllers/package.controller";

const router = Router();

// Package CRUD and Filter endpoints
router.post("/", createPackage);
router.get("/", getAllPackages);

// Dedicated sub-endpoints (must come before /:id)
router.get("/luxury", getLuxuryPackages);
router.get("/last-minute", getLastMinutePackages);

router.get("/:id", getPackageById);
router.put("/:id", updatePackage);
router.delete("/:id", deletePackage);

export default router;
