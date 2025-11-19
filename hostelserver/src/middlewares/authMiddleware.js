import jwt from "jsonwebtoken";
import Student from "../models/Student.js";
import Admin from "../models/Admin.js";

/**
 * Middleware to protect routes using JWT authentication.
 * Expects Authorization header with Bearer token.
 * Attaches `req.user` with the authenticated student's basic info (password excluded).
 */
export default async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization token missing" });
    }

    const token = authHeader.split(" ")[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (!payload || !payload.id) {
      return res.status(401).json({ message: "Invalid token" });
    }

    // If token belongs to an admin (payload.type === 'admin'), load Admin
    if (payload.type === "admin") {
      const admin = await Admin.findById(payload.id).select("-password");
      if (!admin) return res.status(401).json({ message: "Admin not found" });

      req.user = {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role || "admin",
      };
      return next();
    }

    // Otherwise load student from DB (exclude password) and attach to req.user
    const student = await Student.findById(payload.id).select("-password");
    if (!student) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = {
      id: student._id,
      name: student.name,
      email: student.email,
      rollNumber: student.rollNumber,
      course: student.course,
      year: student.year,
    };

    return next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    return res.status(500).json({ message: "Internal server error" });
  }
}
