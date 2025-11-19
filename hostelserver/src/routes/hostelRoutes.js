import express from 'express';
import {
  createHostel,
  listHostels,
  getHostel,
  updateHostel,
  deleteHostel,
  getHostelRooms,
} from '../controllers/hostelController.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import roleMiddleware from '../middlewares/roleMiddleware.js';

const router = express.Router();

// Public: list hostels
router.get('/', listHostels);
// Create hostel (admin should protect this route)
// Protected: only admins can create/update/delete hostels
router.post('/', authMiddleware, roleMiddleware('admin'), createHostel);
// Single hostel
router.get('/:id', getHostel);
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateHostel);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteHostel);
// Rooms for a hostel
router.get('/:id/rooms', getHostelRooms);

export default router;
