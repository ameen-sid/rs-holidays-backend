import { Router } from "express";
import {
  createPackage,
  getAllPackages,
  getLuxuryPackages,
  getDomesticPackages,
  getDevinePackages,
  getRomanticPackages,
  getHeritagePackages,
  getLastMinutePackages,
  getPackageById,
  updatePackage,
  deletePackage,
} from "../controllers/package.controller";
import { requireAdmin } from "../middlewares/auth.middleware";

const router = Router();

// Public: Package Query & Filter endpoints
router.get("/", getAllPackages);

// Sub-filter endpoints (MUST come before /:id)
router.get("/luxury", getLuxuryPackages);
router.get("/domestic", getDomesticPackages);
router.get("/devine", getDevinePackages);
router.get("/romantic", getRomanticPackages);
router.get("/heritage", getHeritagePackages);
router.get("/last-minute", getLastMinutePackages);

router.get("/:id", getPackageById);

// Protected: Admin / Agent CRUD operations
router.post("/", requireAdmin, createPackage);
router.put("/:id", requireAdmin, updatePackage);
router.delete("/:id", requireAdmin, deletePackage);

export default router;
