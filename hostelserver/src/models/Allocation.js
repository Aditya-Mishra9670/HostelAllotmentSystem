import mongoose from "mongoose";

const allocationSchema = new mongoose.Schema({
  // student might be null for some cases; use application to link the source
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: false,
  },
  // link back to the application used to create this allocation
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Allotmentapply",
    required: false,
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Room",
    required: true,
  },
  hostel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Hostel",
    required: true,
  },
  dateAllocated: {
    type: Date,
    default: Date.now,
  },
});

const Allocation = mongoose.model("Allocation", allocationSchema);

export default Allocation;
