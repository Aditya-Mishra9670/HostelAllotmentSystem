import Allotmentapply from "../models/Allotmentapply.js";
import Room from "../models/Room.js";

/**
 * Create a hostel application.
 * Accepts applicant details and an ordered `preferences` array.
 * If the request is authenticated (student), links the application to that student.
 */
export const hostelApplication = async (req, res) => {
    try {
        const payload = req.body || {};

        // Required fields
        const { name, email, course, year, contactNumber, preferences, applicationYear } = payload;
        if (!name || !email || !course || !year || !contactNumber || !preferences || !Array.isArray(preferences) || preferences.length === 0) {
            return res.status(400).json({ message: "Missing required fields: name, email, course, year, contactNumber, preferences" });
        }

        // applicationYear is required to scope applications per cycle
        const appYear = applicationYear || (new Date()).getFullYear().toString();

        // Normalize and resolve preferences: convert preferredRoomNumber -> preferredRoom (ObjectId) when possible
        const resolvedPreferences = [];
        for (const p of preferences) {
            if (!p.hostel) return res.status(400).json({ message: "Each preference must include a hostel id and priority" });
            const pref = {
                hostel: p.hostel,
                priority: Number(p.priority) || 1,
            };

            if (p.roomType) pref.roomType = p.roomType;

            // If client provided preferredRoom (id), accept it
            if (p.preferredRoom) pref.preferredRoom = p.preferredRoom;

            // If client provided preferredRoomNumber, try to find the Room in that hostel
            if (p.preferredRoomNumber) {
                const room = await Room.findOne({ roomNumber: String(p.preferredRoomNumber), hostel: p.hostel }).lean();
                if (room) {
                    pref.preferredRoom = room._id;
                } else {
                    // still store the provided room number for reference
                    pref.preferredRoomNumber = String(p.preferredRoomNumber);
                }
            }

            resolvedPreferences.push(pref);
        }

        // Build application document
        const applicationData = {
            student: req.user && req.user.id ? req.user.id : undefined,
            applicationYear: String(appYear),
            name,
            email,
            rollNumber: payload.rollNumber || undefined,
            course,
            year: Number(year),
            contactNumber,
            address: payload.address,
            gender: payload.gender,
            category: payload.category,
            specialNeeds: payload.specialNeeds || false,
            isInternational: payload.isInternational || false,
            previousStudent: payload.previousStudent || false,
            previousHostel: payload.previousHostel,
            previousRoom: payload.previousRoom,
            roommatePreference: payload.roommatePreference,
            preferences: resolvedPreferences,
            documents: payload.documents || [],
            distanceToHome: payload.distanceToHome || 0,
            cgpa: payload.cgpa,
            behaviourRating: payload.behaviourRating,
            priorityCategory: payload.priorityCategory,
            priorityPoints: payload.priorityPoints || 0,
            manualBoost: payload.manualBoost || 0,
        };

        // Create and save
        const application = new Allotmentapply(applicationData);
        await application.save();

        return res.status(201).json({ message: "Application submitted", application });
    } catch (err) {
        // Duplicate key (unique per-student-per-year or rollNumber-year)
        if (err && err.code === 11000) {
            // Extract useful duplicate key info if available
            const dupInfo = err.keyValue || {};
            console.error('hostelApplication duplicate key error:', { code: err.code, keyValue: dupInfo, message: err.message });
            return res.status(409).json({ message: "An application for this student/roll number already exists for the selected year", details: dupInfo });
        }

        // Generic error handling: log full error and return structured error info.
        const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
        console.error('hostelApplication unexpected error:', {
            name: err && err.name,
            message: err && err.message,
            stack: err && err.stack,
            code: err && err.code,
        });

        const responsePayload = { message: 'Internal Server Error' };
        if (err && err.message) responsePayload.error = err.message;
        if (isDev && err && err.stack) responsePayload.stack = err.stack;
        if (err && err.code) responsePayload.code = err.code;

        return res.status(500).json(responsePayload);
    }
};

export default { hostelApplication };

export const me = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
        // req.user is populated by authMiddleware and already excludes password
        return res.json({ student: req.user });
    } catch (err) {
        console.error('studentMe error:', err);
        return res.status(500).json({ message: err.message });
    }
};