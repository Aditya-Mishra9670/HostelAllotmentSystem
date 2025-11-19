import mongoose from "mongoose";

const hostelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    required: true,
  },
  capacity: {
    type: Number,
    required: true,
  },
  amenities: {
    type: [String],
    required: true,
  },
});

const Hostel = mongoose.model("Hostel", hostelSchema);

export default Hostel;
