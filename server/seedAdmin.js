require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const MONGO_URI = process.env.MONGO_URI;

async function run() {
  const staffId = 'ADMIN001';
  const email = 'admin@deepslot.local';
  const password = 'Admin@123';

  if (!MONGO_URI) {
    console.error('❌ MONGO_URI is missing from .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);

    console.log('✅ Connected to MongoDB');

    const userSchema = new mongoose.Schema({
      staffId: {
        type: String,
        unique: true,
        sparse: true,
      },

      email: {
        type: String,
        required: true,
        unique: true,
      },

      passwordHash: {
        type: String,
        required: true,
      },

      fullName: String,

      phone: String,

      address: String,

      officeId: String,

      role: {
        type: String,
        enum: ['citizen', 'officer', 'admin'],
        default: 'citizen',
      },

      createdAt: {
        type: Date,
        default: Date.now,
      },
    });

    const User =
      mongoose.models.User ||
      mongoose.model('User', userSchema);

    const passwordHash =
      await bcrypt.hash(password, 10);

    let user = await User.findOne({
      email,
    });

    if (user) {
      console.log('Admin already exists.');

      user.staffId = staffId;
      user.email = email;
      user.fullName = 'DeepSlot Administrator';
      user.role = 'admin';
      user.passwordHash = passwordHash;

      await user.save();

      console.log('✅ Admin account updated');
    } else {
      user = await User.create({
        staffId,
        email,
        passwordHash,
        fullName: 'DeepSlot Administrator',
        role: 'admin',
      });

      console.log('✅ Admin account created');
    }

    console.log('');
    console.log('================================');
    console.log('       DEEPSLOT ADMIN LOGIN');
    console.log('================================');
    console.log('Staff ID :', staffId);
    console.log('Email    :', email);
    console.log('Password :', password);
    console.log('Role     :', user.role);
    console.log('================================');

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
      },
      process.env.JWT_SECRET || 'dev_secret_change_me',
      {
        expiresIn: '7d',
      }
    );

    console.log('');
    console.log('JWT created successfully.');
    console.log('Token:', token);

    await mongoose.disconnect();

    console.log('');
    console.log('✅ Done');
    process.exit(0);

  } catch (error) {
    console.error('❌ Admin seed failed');
    console.error(error);

    await mongoose.disconnect();

    process.exit(1);
  }
}

run();