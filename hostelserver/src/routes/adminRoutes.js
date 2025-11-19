import express from "express";
import { runAllocationHandler, listApplications, approveApplication, bulkApprove, deleteApplication, allocateRoomToApplication } from "../controllers/adminController.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import roleMiddleware from "../middlewares/roleMiddleware.js";
import { getStudentByRoll, updateStudent } from "../controllers/adminController.js";

const router = express.Router();

// Protected admin endpoint to trigger allocation for a session
// Require both authentication and admin role
router.post("/run-allocation", authMiddleware, roleMiddleware('admin'), runAllocationHandler);
// Get applications (filter by year/status)
router.get("/applications", authMiddleware, roleMiddleware('admin'), listApplications);
// Approve single
router.post("/applications/:id/approve", authMiddleware, roleMiddleware('admin'), approveApplication);
// Bulk approve
router.post("/applications/bulk-approve", authMiddleware, roleMiddleware('admin'), bulkApprove);
// Delete application
router.delete("/applications/:id", authMiddleware, roleMiddleware('admin'), deleteApplication);
// Manual allocation of a room to an application (admin only)
router.post("/applications/:id/allocate", authMiddleware, roleMiddleware('admin'), allocateRoomToApplication);

// Admin: manage students
router.get('/student/:roll', authMiddleware, roleMiddleware('admin'), getStudentByRoll);
router.put('/student/:id', authMiddleware, roleMiddleware('admin'), updateStudent);

export default router;

