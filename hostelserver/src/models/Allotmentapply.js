
import mongoose from "mongoose";

/**
 * Enhanced Allotmentapply model to support allocation policies.
 * - Supports both new applicants and continuing students (linked via `student`).
 * - Stores ordered preferences and per-session uniqueness.
 * - Stores priority/category points and a computed score used by allocation algorithm.
 */

const preferenceSchema = new mongoose.Schema(
  {
    hostel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hostel",
      required: true,
    },
    priority: {
      type: Number,
      required: true,
      min: 1,
    },
    // Optional finer-grained preference (single/double room, wing, etc.)
    roomType: { type: String },
    // Allow student to request a specific room (optional). The allocation
    // algorithm can use this to attempt an exact-room allocation if available.
    preferredRoom: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
    // If a student prefers a room but doesn't know/submit the id, they can
    // supply a room number string as an alternative. Not enforced as unique.
    preferredRoomNumber: { type: String },
  },
  { _id: false }
);

const allotmentApplySchema = new mongoose.Schema(
  {
    // Link to existing student (if any). If absent, rollNumber/email identify applicant.
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: false },

    // Application session / academic year (useful to make applications per-cycle unique)
    applicationYear: { type: String, required: true },

    // Applicant basic details
    name: { type: String, required: true },
    email: { type: String, required: true },
    rollNumber: { type: String },
    course: { type: String, required: true },
    year: { type: Number, required: true },
    contactNumber: { type: String, required: true },
    address: { type: String },
    gender: { type: String, enum: ["male", "female", "other"], required: false },

    // Special categories that may affect allocation priority (e.g., sports quota, disability)
    category: { type: String },
    specialNeeds: { type: Boolean, default: false },
    isInternational: { type: Boolean, default: false },
  // Metrics used by allocation algorithm
  distanceToHome: { type: Number, default: 0 }, // in kilometers
  cgpa: { type: Number, min: 0, max: 10 },
  behaviourRating: { type: Number, min: 0, max: 10 },

    // Continuing student details
    previousStudent: { type: Boolean, default: false },
    previousHostel: { type: mongoose.Schema.Types.ObjectId, ref: "Hostel" },
    previousRoom: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },

    // Roommate preference: a student id (optional)
    roommatePreference: { type: mongoose.Schema.Types.ObjectId, ref: "Student" },

    // Ordered preferences (at least one required)
    preferences: {
      type: [preferenceSchema],
      validate: [(arr) => Array.isArray(arr) && arr.length > 0, "At least one preference is required"],
      required: true,
    },

    // Documents (IDs/URLs) supplied during application
    documents: [
      {
        name: String,
        url: String,
      },
    ],

    // Workflow fields
    applicationDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "waitlisted"],
      default: "pending",
    },
    notes: { type: String },

    // Policy / priority fields used by the allocation algorithm (computed or set)
    priorityCategory: { type: String },
    priorityPoints: { type: Number, default: 0 },
    manualBoost: { type: Number, default: 0 },
    // Computed score used for sorting candidates during allocation
    computedScore: { type: Number, default: 0, index: true },

    // Allocation outcome fields
    allocatedHostel: { type: mongoose.Schema.Types.ObjectId, ref: "Hostel" },
    allocatedRoom: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
    allocationRecord: { type: mongoose.Schema.Types.ObjectId, ref: "Allocation" },
    allocationDate: { type: Date },

    // Audit / history of status changes
    statusHistory: [
      {
        status: { type: String },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student" },
        note: String,
      },
    ],
    // Admin approval fields (set by admin after reviewing allocation)
    adminApproved: { type: Boolean, default: false },
    adminApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
    adminApprovedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Indexes to support allocation and per-session uniqueness
// Ensure a student can't apply more than once per applicationYear (sparse to allow non-linked applicants)
allotmentApplySchema.index({ student: 1, applicationYear: 1 }, { unique: true, sparse: true });
// Prevent duplicate rollNumber in the same session
allotmentApplySchema.index({ rollNumber: 1, applicationYear: 1 }, { unique: true, sparse: true });
// Faster sorting by computedScore (descending) and applicationDate
allotmentApplySchema.index({ computedScore: -1, applicationDate: 1 });
allotmentApplySchema.index({ email: 1 });

const Allotmentapply = mongoose.model("Allotmentapply", allotmentApplySchema);

export default Allotmentapply;
