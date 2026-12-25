import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { validateRequiredEnv } from '../config/env.js';
import User from '../models/User.js';
import { ROLES } from '../utils/constants.js';

/**
 * Seeds starter accounts for local evaluation (idempotent).
 * Run with: npm run seed
 */
const seedUsers = async () => {
  validateRequiredEnv();
  await connectDB();

  const starterAccounts = [
    {
      name: 'Campus Admin',
      email: 'admin@fixflow.edu',
      password: 'Password@123',
      role: ROLES.ADMIN,
      department: 'Campus Facilities',
      phone: '9000000001',
    },
    {
      name: 'Ravi Kumar (Technician)',
      email: 'tech1@fixflow.edu',
      password: 'Password@123',
      role: ROLES.TECHNICIAN,
      department: 'Electrical & IT Maintenance',
      phone: '9000000002',
    },
    {
      name: 'Ananya Verma (Technician)',
      email: 'tech2@fixflow.edu',
      password: 'Password@123',
      role: ROLES.TECHNICIAN,
      department: 'Civil & Plumbing',
      phone: '9000000003',
    },
    {
      name: 'Aarav Sharma (Student)',
      email: 'student@fixflow.edu',
      password: 'Password@123',
      role: ROLES.STUDENT,
      department: 'Computer Science',
      phone: '9000000004',
    },
  ];

  for (const account of starterAccounts) {
    const existing = await User.findOne({ email: account.email });
    if (!existing) {
      await User.create(account);
      console.log(`Created ${account.role}: ${account.email}`);
    } else {
      console.log(`Already exists (${account.role}): ${account.email}`);
    }
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
};

seedUsers().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
