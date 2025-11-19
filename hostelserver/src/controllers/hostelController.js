import Hostel from "../models/Hostel.js";
import Room from "../models/Room.js";

/**
 * Hostel controller
 * - createHostel(req,res)
 * - listHostels(req,res)
 * - getHostel(req,res)
 * - updateHostel(req,res)
 * - deleteHostel(req,res)
 * - getHostelRooms(req,res)
 */

/**
 * Create a new hostel
 * Body: { name, location, capacity, amenities[] }
 */
export const createHostel = async (req, res) => {
  try {
    const { name, location, capacity, amenities, rooms } = req.body || {};

    // If capacity not provided but rooms array present, compute total capacity
    let finalCapacity = capacity != null ? Number(capacity) : undefined;
    if ((finalCapacity == null || Number.isNaN(finalCapacity)) && Array.isArray(rooms) && rooms.length > 0) {
      finalCapacity = rooms.reduce((sum, r) => sum + (Number(r.capacity) || 0), 0);
    }

    if (!name || !location || (finalCapacity == null || Number.isNaN(finalCapacity))) {
      return res.status(400).json({ message: "Missing required fields: name, location, capacity (or provide rooms with capacities)" });
    }

    const hostel = new Hostel({ name, location, capacity: finalCapacity, amenities: Array.isArray(amenities) ? amenities : [] });
    await hostel.save();

    let createdRooms = [];
    // If rooms provided, create them and link to the hostel
    if (Array.isArray(rooms) && rooms.length > 0) {
      const roomDocs = rooms.map((r) => ({
        roomNumber: String(r.roomNumber),
        hostel: hostel._id,
        capacity: Number(r.capacity) || 1,
        amenities: Array.isArray(r.amenities) ? r.amenities : [],
      }));
      try {
        createdRooms = await Room.insertMany(roomDocs, { ordered: false });
      } catch (roomErr) {
        // insertMany may throw on duplicates; capture created docs if any
        if (roomErr && Array.isArray(roomErr.insertedDocs)) {
          createdRooms = roomErr.insertedDocs;
        }
        // continue; report the error in response
        console.warn('Some rooms failed to insert:', roomErr.message || roomErr);
      }
    }

    return res.status(201).json({ message: "Hostel created", hostel, rooms: createdRooms });
  } catch (err) {
    console.error("createHostel error:", err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'Duplicate key error - possibly roomNumber or hostel already exists', detail: err.message });
    }
    return res.status(500).json({ message: err.message });
  }
};

/**
 * List hostels with optional pagination
 */
export const listHostels = async (req, res) => {
  try {
    const { limit = 50, skip = 0, q } = req.query || {};
    const filter = {};
    if (q) filter.name = { $regex: q, $options: 'i' };
    const hostels = await Hostel.find(filter).skip(Number(skip)).limit(Number(limit)).lean();
    return res.status(200).json({ hostels });
  } catch (err) {
    console.error("listHostels error:", err);
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Get hostel by id
 */
export const getHostel = async (req, res) => {
  try {
    const { id } = req.params;
    const hostel = await Hostel.findById(id).lean();
    if (!hostel) return res.status(404).json({ message: "Hostel not found" });
    return res.status(200).json(hostel);
  } catch (err) {
    console.error("getHostel error:", err);
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Update hostel
 */
export const updateHostel = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body || {};
    if (updates.capacity) updates.capacity = Number(updates.capacity);
    const hostel = await Hostel.findByIdAndUpdate(id, updates, { new: true }).lean();
    if (!hostel) return res.status(404).json({ message: "Hostel not found" });
    return res.status(200).json({ message: "Hostel updated", hostel });
  } catch (err) {
    console.error("updateHostel error:", err);
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Delete hostel (only if no rooms or allocations exist ideally)
 */
export const deleteHostel = async (req, res) => {
  try {
    const { id } = req.params;
    // Check for rooms
    const rooms = await Room.find({ hostel: id }).limit(1).lean();
    if (rooms && rooms.length > 0) return res.status(400).json({ message: "Cannot delete hostel with existing rooms" });

    const hostel = await Hostel.findByIdAndDelete(id).lean();
    if (!hostel) return res.status(404).json({ message: "Hostel not found" });
    return res.status(200).json({ message: "Hostel deleted" });
  } catch (err) {
    console.error("deleteHostel error:", err);
    return res.status(500).json({ message: err.message });
  }
};

/**
 * Get rooms for a hostel
 */
export const getHostelRooms = async (req, res) => {
  try {
    const { id } = req.params;
    const rooms = await Room.find({ hostel: id }).lean();
    return res.status(200).json({ rooms });
  } catch (err) {
    console.error("getHostelRooms error:", err);
    return res.status(500).json({ message: err.message });
  }
};

export default {
  createHostel,
  listHostels,
  getHostel,
  updateHostel,
  deleteHostel,
  getHostelRooms,
};
