import { Router } from "express";
import { signup, verifyEmail, login } from "../controllers/auth.controller";

const router = Router();

// Signup API
router.post("/signup", signup);

// Verify Email API (accepts token from req.body or query)
router.post("/verify-email", verifyEmail);
router.get("/verify-email", verifyEmail);

// Login API
router.post("/login", login);

export default router;
