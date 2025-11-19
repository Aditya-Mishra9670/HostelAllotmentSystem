#!/usr/bin/env node
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import allotmentAlgorithm from '../src/utils/allotmentAlgorithm.js';

import minimist from 'minimist';
// Simple CLI: node scripts/runAllocation.js --year=2025 --weights='{"distance":5,"cgpa":8,"behaviour":3,"seniority":4}' --limits='{"1":10,"2":20}'
const argv = minimist(process.argv.slice(2));

async function main() {
  try {
    console.log('Connecting to database...');
    await connectDB();
    console.log('Connected to database.');
    const applicationYear = argv.year || argv.applicationYear;
    if (!applicationYear) {
      console.error('applicationYear is required. Use --year=XXXX');
      process.exit(1);
    }

    const safeParse = (input) => {
      if (!input) return null;
      // try direct parse
      try { return JSON.parse(input); } catch (e) {}
      // replace single quotes with double quotes if looks like object
      try { return JSON.parse(input.replace(/'/g, '"')); } catch (e) {}
      // remove backticks
      try { return JSON.parse(input.replace(/`/g, '"')); } catch (e) {}
      // last resort: eval in a safe sandbox-like way (not ideal) - try Function
      try { return Function('return (' + input + ')')(); } catch (e) {}
      throw new Error('Unable to parse JSON input: ' + input);
    };

    const weights = argv.weights ? safeParse(argv.weights) : { distance: 5, cgpa: 5, behaviour: 5, seniority: 5 };
    const limits = argv.limits ? safeParse(argv.limits) : {};

    console.log('Running allocation for', applicationYear);
    const result = await allotmentAlgorithm.runAllocation({ applicationYear, weights, limits });
    console.log('Allocation complete. Allocations created:', result.allocations.length);
    for (const a of result.allocations) {
      console.log(a._id.toString());
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main();
