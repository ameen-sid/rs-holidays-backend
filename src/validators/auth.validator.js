"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.loginSchema = exports.verifyEmailSchema = exports.signupSchema = void 0;
const zod_1 = require("zod");
exports.signupSchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .trim()
        .min(1, "Full name is required")
        .max(150, "Full name must be at most 150 characters"),
    email: zod_1.z
        .string()
        .trim()
        .toLowerCase()
        .email("Invalid email address"),
    mobile: zod_1.z
        .string()
        .trim()
        .min(10, "Mobile number must be at least 10 characters")
        .max(15, "Mobile number must be at most 15 characters"),
    password: zod_1.z
        .string()
        .min(6, "Password must be at least 6 characters")
        .max(100, "Password must be at most 100 characters"),
    role: zod_1.z
        .string()
        .trim()
        .toUpperCase()
        .optional()
        .default("USER"),
});
exports.verifyEmailSchema = zod_1.z.object({
    token: zod_1.z
        .string()
        .trim()
        .min(1, "Verification token is required"),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z
        .string()
        .trim()
        .toLowerCase()
        .email("Invalid email address"),
    password: zod_1.z
        .string()
        .min(1, "Password is required"),
});
exports.forgotPasswordSchema = zod_1.z.object({
    email: zod_1.z
        .string()
        .trim()
        .toLowerCase()
        .email("Invalid email address"),
});
exports.resetPasswordSchema = zod_1.z
    .object({
    token: zod_1.z.string().trim().min(1, "Reset token is required"),
    newPassword: zod_1.z
        .string()
        .min(6, "Password must be at least 6 characters")
        .max(100, "Password must be at most 100 characters"),
    confirmPassword: zod_1.z.string().min(1, "Confirm password is required"),
})
    .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});
//# sourceMappingURL=auth.validator.js.map