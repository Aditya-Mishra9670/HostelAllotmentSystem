#!/usr/bin/env node
import dotenv from 'dotenv';
dotenv.config();

import connectDB from '../src/config/db.js';
import Hostel from '../src/models/Hostel.js';
import Room from '../src/models/Room.js';
import Student from '../src/models/Student.js';
import Allotmentapply from '../src/models/Allotmentapply.js';
import bcrypt from 'bcryptjs';

async function seed() {
  await connectDB();

  // Cleanup (careful in prod)
  await Allotmentapply.deleteMany({ applicationYear: '2025' });
  await Student.deleteMany({ rollNumber: /TEST/ });
  await Room.deleteMany({ roomNumber: /TEST/ });
  await Hostel.deleteMany({ name: /TEST/ });

  // Create two hostels
  const h1 = new Hostel({ name: 'TEST Hostel A', location: 'Campus North', capacity: 10, amenities: ['wifi'] });
  const h2 = new Hostel({ name: 'TEST Hostel B', location: 'Campus South', capacity: 10, amenities: ['ac'] });
  await h1.save();
  await h2.save();

  // Create rooms for each hostel
  const rooms = [];
  for (let i = 1; i <= 5; i++) {
    const r1 = new Room({ roomNumber: `TEST-A-${i}`, hostel: h1._id, capacity: i % 2 === 0 ? 2 : 1, amenities: ['fan'] });
    const r2 = new Room({ roomNumber: `TEST-B-${i}`, hostel: h2._id, capacity: i % 2 === 0 ? 2 : 1, amenities: ['fan'] });
    await r1.save(); await r2.save();
    rooms.push(r1, r2);
  }

  // Create students and applications
  const students = [];
  for (let i = 1; i <= 6; i++) {
    const roll = `TEST-R${i}`;
    const pwd = await bcrypt.hash('password', 10);
    const st = new Student({ name: `Test Student ${i}`, email: `test${i}@example.com`, rollNumber: roll, password: pwd, course: 'CS', year: (i % 3) + 1 });
    await st.save();
    students.push(st);

    // preferences: prefer Hostel A first for odd students, B for even
    const prefHostel = (i % 2 === 1) ? h1._id : h2._id;
    const otherHostel = (i % 2 === 1) ? h2._id : h1._id;

    const application = new Allotmentapply({
      student: st._id,
      applicationYear: '2025',
      name: st.name,
      email: st.email,
      rollNumber: st.rollNumber,
      course: st.course,
      year: st.year,
      contactNumber: '9999999999',
      preferences: [
        { hostel: prefHostel, priority: 1 },
        { hostel: otherHostel, priority: 2 }
      ],
      distanceToHome: i * 10,
      cgpa: 6 + i * 0.5,
      behaviourRating: 5 + (i % 3),
      priorityPoints: i,
    });
    await application.save();
  }

  console.log('Seed complete: hostels, rooms, students, applications created.');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
