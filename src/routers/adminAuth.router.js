"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const adminAuth_controller_1 = require("../controllers/adminAuth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Admin Authentication Endpoints
router.post("/login", adminAuth_controller_1.adminLogin);
router.post("/logout", adminAuth_controller_1.adminLogout);
router.get("/me", auth_middleware_1.requireAdmin, adminAuth_controller_1.getAdminProfile);
// Legacy alias / convenience paths
router.post("/auth/login", adminAuth_controller_1.adminLogin);
router.post("/auth/logout", adminAuth_controller_1.adminLogout);
router.get("/auth/me", auth_middleware_1.requireAdmin, adminAuth_controller_1.getAdminProfile);
// Admin User & Agent Management Endpoints
router.get("/users", auth_middleware_1.requireAdmin, adminAuth_controller_1.getAllUsers);
router.patch("/agents/:id/approve", auth_middleware_1.requireAdmin, adminAuth_controller_1.approveAgent);
router.patch("/agents/:id/reject", auth_middleware_1.requireAdmin, adminAuth_controller_1.rejectAgent);
router.patch("/users/:id/status", auth_middleware_1.requireAdmin, adminAuth_controller_1.updateUserStatus);
router.post("/users/:id/logout", auth_middleware_1.requireAdmin, adminAuth_controller_1.terminateUserSession);
exports.default = router;
//# sourceMappingURL=adminAuth.router.js.map