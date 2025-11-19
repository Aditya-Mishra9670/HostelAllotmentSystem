import Room from "../models/Room.js";
import mongoose from "mongoose";

/**
 * Create a new room
 * Body: { roomNumber, hostel, capacity, amenities[] }
 */
export const createRoom = async (req, res) => {
  try {
    const { roomNumber, hostel, capacity = 1, amenities = [] } = req.body || {};
    if (!roomNumber || !hostel) return res.status(400).json({ message: 'roomNumber and hostel are required' });
    if (!mongoose.Types.ObjectId.isValid(hostel)) return res.status(400).json({ message: 'Invalid hostel id' });

    const room = new Room({ roomNumber: String(roomNumber), hostel, capacity: Number(capacity) || 1, amenities: Array.isArray(amenities) ? amenities : [] });
    await room.save();
    return res.status(201).json({ message: 'Room created', room });
  } catch (err) {
    console.error('createRoom error:', err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'Duplicate room (roomNumber already exists for this hostel)', detail: err.message });
    }
    return res.status(500).json({ message: err.message });
  }
};

export const listRoomsByHostel = async (req, res) => {
  try {
    const { hostelId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(hostelId)) return res.status(400).json({ message: 'Invalid hostel id' });
    const rooms = await Room.find({ hostel: hostelId }).lean();
    return res.status(200).json({ rooms });
  } catch (err) {
    console.error('listRoomsByHostel error:', err);
    return res.status(500).json({ message: err.message });
  }
};

export default { createRoom, listRoomsByHostel };
