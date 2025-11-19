import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Student from "../models/Student.js";

/**
 * Register a new student.
 * Expects: { name, email, rollNumber, course, year, password } in req.body
 * Returns: 201 with token and student data on success.
 */
export const register = async (req, res) => {
  try {
    const { name, email, rollNumber, course, year, password } = req.body;

    // Validate input
    if (!name || !email || !rollNumber || !course || !year || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Prevent duplicate students (by roll number)
    const existingStudent = await Student.findOne({ rollNumber });
    if (existingStudent) {
      return res.status(400).json({ message: "Student already exists" });
    }

    // Hash the password and create the student
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const student = new Student({
      name,
      email,
      rollNumber,
      course,
      year,
      password: hashedPassword,
    });
    await student.save();

    // Sign a JWT token
    const token = jwt.sign({ id: student._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    // Respond with token and basic student data
    return res.status(201).json({
      message: "Registration successful",
      token,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        course: student.course,
        year: student.year,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Authenticate an existing student.
 * Expects: { rollNumber, password } in req.body
 * Returns: 200 with token and student data on success.
 */
export const login = async (req, res) => {
  try {
    const { rollNumber, password } = req.body;

    // Validate input
    if (!rollNumber || !password) {
      return res.status(400).json({ message: "Roll number and password required" });
    }

    // Find the student by roll number
    const student = await Student.findOne({ rollNumber });
    if (!student || !student.password) {
      // Student not found or no password set
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Compare provided password with stored hash
    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Sign a JWT token
    const token = jwt.sign({ id: student._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    // Respond with token and basic student data
    return res.status(200).json({
      message: "Login successful",
      token,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        course: student.course,
        year: student.year,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: error.message });
  }
};
