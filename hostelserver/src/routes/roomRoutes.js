import express from 'express';
import { createRoom, listRoomsByHostel } from '../controllers/roomController.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import roleMiddleware from '../middlewares/roleMiddleware.js';

const router = express.Router();

// Create room (admin only)
router.post('/', authMiddleware, roleMiddleware('admin'), createRoom);

// List rooms by hostel (public)
router.get('/hostel/:hostelId', listRoomsByHostel);

export default router;
