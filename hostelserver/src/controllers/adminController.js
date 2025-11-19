import allotmentAlgorithm from "../utils/allotmentAlgorithm.js";
import mongoose from "mongoose";
import Allotmentapply from "../models/Allotmentapply.js";
import Allocation from "../models/Allocation.js";
import Admin from "../models/Admin.js";
import Student from "../models/Student.js";


/**
 * POST /api/admin/run-allocation
 * Body: { applicationYear: string, weights: {...}, limits: {...} }
 */
export const runAllocationHandler = async (req, res) => {
	try {
		const { applicationYear, weights, limits } = req.body;
		if (!applicationYear) return res.status(400).json({ message: "applicationYear is required" });

		// Run allocation (no transaction by default)
		const result = await allotmentAlgorithm.runAllocation({ applicationYear, weights, limits });

		// Build a simple report
		const report = {
			allocated: result.allocations.length,
			allocationIds: result.allocations.map(a => a._id),
		};

		return res.json({ message: "Allocation completed", report });
	} catch (err) {
		console.error("runAllocationHandler error:", err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * List recent allocations or pending applications for review
 */
export const listApplications = async (req, res) => {
	try {
		const { applicationYear, status } = req.query;
		const filter = {};
		if (applicationYear) filter.applicationYear = applicationYear;
		if (status) filter.status = status;

		const apps = await Allotmentapply.find(filter).populate('allocatedHostel allocatedRoom allocationRecord').sort({ computedScore: -1, applicationDate: 1 }).lean();
		return res.json({ count: apps.length, applications: apps });
	} catch (err) {
		console.error('listApplications error:', err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * Approve a single application by id (admin action). Optionally creates Allocation if missing.
 */
export const approveApplication = async (req, res) => {
	try {
		const { id } = req.params;
		const adminId = req.user && req.user.id;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid id' });

		const app = await Allotmentapply.findById(id);
		if (!app) return res.status(404).json({ message: 'Application not found' });

		// If allocation record exists, mark admin approved
		app.adminApproved = true;
		app.adminApprovedBy = adminId;
		app.adminApprovedAt = new Date();
		await app.save();

		return res.json({ message: 'Application approved', applicationId: app._id });
	} catch (err) {
		console.error('approveApplication error:', err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * Bulk approve applications by a list of ids
 */
export const bulkApprove = async (req, res) => {
	try {
		const { ids } = req.body;
		if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ message: 'ids array required' });
		const adminId = req.user && req.user.id;

		const result = await Allotmentapply.updateMany({ _id: { $in: ids } }, { $set: { adminApproved: true, adminApprovedBy: adminId, adminApprovedAt: new Date() } });
		return res.json({ message: 'Bulk approve complete', modifiedCount: result.modifiedCount });
	} catch (err) {
		console.error('bulkApprove error:', err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * Delete an application and optionally its allocation
 */
export const deleteApplication = async (req, res) => {
	try {
		const { id } = req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid id' });

		const app = await Allotmentapply.findById(id);
		if (!app) return res.status(404).json({ message: 'Application not found' });

		// If there is an allocation record, remove it
		if (app.allocationRecord) {
			await Allocation.findByIdAndDelete(app.allocationRecord);
		}

		await Allotmentapply.findByIdAndDelete(id);
		return res.json({ message: 'Application deleted' });
	} catch (err) {
		console.error('deleteApplication error:', err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * Admin: allocate a specific room to an application (manual allocation).
 * Endpoint: POST /api/admin/applications/:id/allocate
 * Body: { roomId }
 * Rules: cannot overwrite existing allocation (application.allocationRecord must be empty)
 *        room capacity must allow another student
 */
export const allocateRoomToApplication = async (req, res) => {
	try {
		const { id } = req.params;
		const { roomId } = req.body;
		const adminId = req.user && req.user.id;

		if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(roomId)) {
			return res.status(400).json({ message: 'Invalid application id or room id' });
		}

		const app = await Allotmentapply.findById(id);
		if (!app) return res.status(404).json({ message: 'Application not found' });

		if (app.allocationRecord) {
			return res.status(409).json({ message: 'Application already has an allocation; cannot overwrite' });
		}

		const room = await (await import('../models/Room.js')).default.findById(roomId);
		if (!room) return res.status(404).json({ message: 'Room not found' });

		// Count existing allocations for the room
		const currentCount = await Allocation.countDocuments({ room: roomId });
		if (currentCount >= (room.capacity || 1)) {
			return res.status(409).json({ message: 'Room is full' });
		}

		// Create allocation
		const alloc = new Allocation({
			student: app.student || null,
			application: app._id,
			room: room._id,
			hostel: room.hostel,
		});
		await alloc.save();

		// Update application
		app.allocatedHostel = room.hostel;
		app.allocatedRoom = room._id;
		app.allocationRecord = alloc._id;
		app.allocationDate = new Date();
		app.status = 'approved';
		app.adminApproved = true;
		app.adminApprovedBy = adminId;
		app.adminApprovedAt = new Date();
		await app.save();

		return res.status(201).json({ message: 'Room allocated', allocation: alloc });
	} catch (err) {
		console.error('allocateRoomToApplication error:', err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * Admin: fetch student by roll number
 * GET /api/admin/student/:roll
 */
export const getStudentByRoll = async (req, res) => {
	try {
		const { roll } = req.params;
		if (!roll) return res.status(400).json({ message: 'roll is required' });
		const student = await Student.findOne({ rollNumber: roll }).select('-password').lean();
		if (!student) return res.status(404).json({ message: 'Student not found' });
		return res.json({ student });
	} catch (err) {
		console.error('getStudentByRoll error:', err);
		return res.status(500).json({ error: err.message });
	}
};

/**
 * Admin: update student by id
 * PUT /api/admin/student/:id
 * Body: allowed fields e.g. behaviourRating, cgpa, name, email, course, year
 */
export const updateStudent = async (req, res) => {
	try {
		const { id } = req.params;
		const updates = req.body || {};
		// whitelist fields that admin may update
		const allowed = ['behaviourRating', 'cgpa', 'name', 'email', 'course', 'year', 'contactNumber'];
		const data = {};
		for (const k of Object.keys(updates)) {
			if (allowed.includes(k)) data[k] = updates[k];
		}
		const student = await Student.findByIdAndUpdate(id, data, { new: true }).select('-password').lean();
		if (!student) return res.status(404).json({ message: 'Student not found' });
		return res.json({ message: 'Student updated', student });
	} catch (err) {
		console.error('updateStudent error:', err);
		return res.status(500).json({ error: err.message });
	}
};

export default { runAllocationHandler, listApplications, approveApplication, bulkApprove, deleteApplication };

