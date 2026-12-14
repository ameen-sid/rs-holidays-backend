"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
// Signup API
router.post("/signup", auth_controller_1.signup);
// Verify Email API
router.post("/verify-email", auth_controller_1.verifyEmail);
router.get("/verify-email", auth_controller_1.verifyEmail);
// Login / Logout / Live Session Heartbeat APIs
router.post("/login", auth_controller_1.login);
router.post("/logout", auth_controller_1.logout);
router.post("/heartbeat", auth_middleware_1.authenticate, auth_controller_1.heartbeat);
// Forgot Password API
router.post("/forgot-password", auth_controller_1.forgotPassword);
// Verify Password Reset Token API
router.get("/verify-reset-token", auth_controller_1.verifyResetToken);
router.post("/verify-reset-token", auth_controller_1.verifyResetToken);
// Reset Password API
router.post("/reset-password", auth_controller_1.resetPassword);
exports.default = router;
//# sourceMappingURL=auth.router.js.map