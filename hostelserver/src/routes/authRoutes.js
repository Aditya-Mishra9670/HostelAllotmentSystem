import express from "express";
import { register, login } from "../controllers/authController.js";

const router = express.Router();

// Route for student registration
router.post("/register", register);

// Route for student login
router.post("/login", login);

export default router;
