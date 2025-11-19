#!/usr/bin/env node
import dotenv from 'dotenv';
dotenv.config({ path: './.env' });

import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import Admin from '../src/models/Admin.js';
import bcrypt from 'bcryptjs';
import minimist from 'minimist';

const argv = minimist(process.argv.slice(2));

async function main() {
  try {
    await connectDB();
    const name = argv.name || argv.n || process.env.SECONDARY_ADMIN_NAME || 'Admin';
    const email = argv.email || argv.e || process.env.SECONDARY_ADMIN_EMAIL;
    const password = argv.password || argv.p || process.env.SECONDARY_ADMIN_PASSWORD || 'admin123';

    if (!email) {
      console.error('email is required. Use --email=admin@example.com');
      process.exit(1);
    }

    const existing = await Admin.findOne({ email });
    if (existing) {
      console.log('Admin already exists:', existing.email);
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const admin = new Admin({ name, email, password: hashed });
    await admin.save();
    console.log('Created admin:', admin.email);
    console.log('You can now login at POST /api/admin/auth/login');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();
