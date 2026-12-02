import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from './models/User.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const adminEmail = 'admin@deepslot.gov';
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      console.log(`Admin already exists: ${adminEmail}`);
      process.exit(0);
    }

    await User.create({
      name: 'System Administrator',
      email: adminEmail,
      phone: '9000000000',
      password: 'adminpassword123',
      role: 'admin',
      isVerified: true,
    });

    console.log('Admin account created successfully!');
    console.log('Email:    admin@deepslot.gov');
    console.log('Password: adminpassword123');
    process.exit(0);
  } catch (error) {
    console.error(`Seed Error: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();
