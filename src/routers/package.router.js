"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const package_controller_1 = require("../controllers/package.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Public: Package Query & Filter endpoints
router.get("/", package_controller_1.getAllPackages);
// Sub-filter endpoints (MUST come before /:id)
router.get("/luxury", package_controller_1.getLuxuryPackages);
router.get("/domestic", package_controller_1.getDomesticPackages);
router.get("/devine", package_controller_1.getDevinePackages);
router.get("/romantic", package_controller_1.getRomanticPackages);
router.get("/heritage", package_controller_1.getHeritagePackages);
router.get("/:id", package_controller_1.getPackageById);
// Protected: Admin / Agent CRUD operations
router.post("/", auth_middleware_1.requireAdmin, package_controller_1.createPackage);
router.put("/:id", auth_middleware_1.requireAdmin, package_controller_1.updatePackage);
router.delete("/:id", auth_middleware_1.requireAdmin, package_controller_1.deletePackage);
exports.default = router;
//# sourceMappingURL=package.router.js.map