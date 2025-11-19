import express from "express";
import { hostelApplication, me as studentMe } from "../controllers/studentController.js"; // named import
import authMiddleware from '../middlewares/authMiddleware.js';
const router = express.Router();

router.post("/hostelApplication", hostelApplication);
// Get current student profile
router.get('/me', authMiddleware, studentMe);

export default router;