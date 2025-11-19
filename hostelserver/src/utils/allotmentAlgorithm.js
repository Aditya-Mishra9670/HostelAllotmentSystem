import Allotmentapply from "../models/Allotmentapply.js";
import Room from "../models/Room.js";
import Hostel from "../models/Hostel.js";
import Allocation from "../models/Allocation.js";
import mongoose from "mongoose";

/**
 * Simple configurable allocation algorithm.
 * - Computes a score for each application using admin-configurable weights.
 * - Applies per-year limits when selecting from sorted candidates.
 * - Attempts to honor exact preferredRoom if available, otherwise assigns any room
 *   in the preferred hostel that satisfies capacity.
 *
 * NOTE: This implementation is intentionally straightforward (greedy). For large
 * scale or complex constraints consider a constraint solver or iterative matching.
 */

/**
 * weights: {
 *   distance: 0..10,
 *   cgpa: 0..10,
 *   behaviour: 0..10,
 *   seniority: 0..10
 * }
 * limits: { year: maxCount, ... } e.g. { 1: 10, 2: 20 }
 */
export async function runAllocation({ applicationYear, weights, limits, session = null } = {}) {
  if (!applicationYear) throw new Error("applicationYear is required");

  // 1) Fetch all pending applications for the session
  const apps = await Allotmentapply.find({ applicationYear, status: "pending" }).lean();

  // 2) Compute scores and update computedScore field (in memory)
  for (const a of apps) {
    a.computedScore = computeScore(a, weights);
  }

  // 3) Sort by computedScore desc, applicationDate asc
  apps.sort((x, y) => {
    if (y.computedScore !== x.computedScore) return y.computedScore - x.computedScore;
    return new Date(x.applicationDate) - new Date(y.applicationDate);
  });

  // 4) Keep track of counts per year to enforce limits
  const yearCounts = {};
  for (const y of Object.keys(limits || {})) yearCounts[y] = 0;

  // 5) Build available rooms map by hostel
  const hostels = await Hostel.find().lean();
  const rooms = await Room.find().lean();
  // Fetch existing allocations and mark rooms already allocated
  const existingAllocs = await Allocation.find().lean();
  const alreadyAllocatedRoomIds = new Set(existingAllocs.map(a => a.room.toString()));
  const availableRoomsByHostel = {};
  for (const r of rooms) {
    const hostelKey = r.hostel ? r.hostel.toString() : "";
    availableRoomsByHostel[hostelKey] = availableRoomsByHostel[hostelKey] || [];
    // Only include rooms that are not already allocated in DB
    if (!alreadyAllocatedRoomIds.has(r._id.toString())) {
      availableRoomsByHostel[hostelKey].push(r);
    }
  }

  const allocations = [];

  // 6) Iterate candidates and allocate greedily while respecting limits
  for (const app of apps) {
    const yr = String(app.year);
    if (limits && limits[yr] != null) {
      if (yearCounts[yr] >= limits[yr]) {
        // limit reached for this year — skip allocation for this candidate
        continue;
      }
    }

    let allocated = false;

    // Try preferences in order
      for (const pref of app.preferences.sort((a,b)=>a.priority-b.priority)) {
      // prefer exact room if requested
      if (pref.preferredRoom) {
        const roomDoc = rooms.find(r => r._id.toString() === String(pref.preferredRoom));
        if (roomDoc && isRoomAvailable(roomDoc, allocations, alreadyAllocatedRoomIds)) {
          allocations.push({ appId: app._id, room: roomDoc, hostel: pref.hostel });
          allocated = true;
          break;
        }
      }

      // try preferredRoomNumber
      if (pref.preferredRoomNumber) {
        const roomDoc = rooms.find(r => String(r.roomNumber) === String(pref.preferredRoomNumber) && String(r.hostel) === String(pref.hostel));
        if (roomDoc && isRoomAvailable(roomDoc, allocations, alreadyAllocatedRoomIds)) {
          allocations.push({ appId: app._id, room: roomDoc, hostel: pref.hostel });
          allocated = true;
          break;
        }
      }

      // Otherwise, pick any room in the hostel with available capacity
  const hostKey = pref.hostel ? String(pref.hostel) : "";
  const hostRooms = availableRoomsByHostel[hostKey] || [];
      // Find a room with capacity > current allocations for that room
      let roomFound = null;
      for (const r of hostRooms) {
        if (isRoomAvailable(r, allocations, alreadyAllocatedRoomIds)) {
          roomFound = r;
          break;
        }
      }

      if (roomFound) {
        allocations.push({ appId: app._id, room: roomFound, hostel: pref.hostel });
        allocated = true;
        break;
      }
    }

    if (allocated) {
      if (limits && limits[yr] != null) yearCounts[yr] = (yearCounts[yr] || 0) + 1;
    }
  }

  // 7) Persist allocations and update application documents
  const createdAllocations = [];
  const mongoSession = session || null;
  for (const a of allocations) {
    // find the original application to fetch student id if present
    const appDoc = apps.find(x => String(x._id) === String(a.appId));
    const allocDoc = new Allocation({
      student: appDoc?.student || null,
      application: a.appId,
      room: a.room._id,
      hostel: a.hostel,
    });
    if (mongoSession) allocDoc.$session(mongoSession);
    await allocDoc.save();
    createdAllocations.push(allocDoc);

    // update application
    await Allotmentapply.findByIdAndUpdate(a.appId, {
      allocatedHostel: a.hostel,
      allocatedRoom: a.room._id,
      allocationRecord: allocDoc._id,
      allocationDate: new Date(),
      status: "approved",
    });
  }

  return { allocations: createdAllocations };
}

function computeScore(app, weights = {}) {
  // Normalize inputs to 0..1 and combine with weights 0..10
  const wDist = (weights.distance || 0) / 10;
  const wCgpa = (weights.cgpa || 0) / 10;
  const wBeh = (weights.behaviour || 0) / 10;
  const wSen = (weights.seniority || 0) / 10;

  // distance: higher distance should probably increase priority. Assume max relevant distance 500km for normalization
  const maxDist = 500;
  const distScore = Math.min(app.distanceToHome || 0, maxDist) / maxDist;

  // cgpa: normalized assuming scale 0..10
  const cgpaScore = ((app.cgpa || 0) / 10);

  // behaviourRating: 0..10 normalized
  const behScore = ((app.behaviourRating || 0) / 10);

  // seniority: map year to seniority factor (higher year => higher seniority)
  const year = app.year || 1;
  const maxYear = 5; // assume 5 years max
  const senScore = Math.min(year, maxYear) / maxYear;

  // computed score 0..1
  const score = distScore * wDist + cgpaScore * wCgpa + behScore * wBeh + senScore * wSen;

  // incorporate priorityPoints and manualBoost (scaled)
  const extra = ((app.priorityPoints || 0) + (app.manualBoost || 0)) / 100; // small bump

  return score + extra;
}

function isRoomAvailable(room, allocations, alreadyAllocatedRoomIds) {
  // If already allocated in DB, it's not available
  if (alreadyAllocatedRoomIds && alreadyAllocatedRoomIds.has(room._id.toString())) return false;
  // Count existing allocations to this room in the current allocation run
  const assigned = allocations.filter(a => a.room._id.toString() === room._id.toString()).length;
  return assigned < (room.capacity || 1);
}

export default { runAllocation, computeScore };
