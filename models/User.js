import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function (v) {
        // Must be a valid email format
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: 'Invalid email format',
    },
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false, // Never returned in queries by default
  },
  isProfileComplete: {
    type: Boolean,
    default: false,
  },
  bio: {
    type: String,
    default: '',
    maxlength: [300, 'Bio must be under 300 characters'],
  },
  linkedin: {
    type: String,
    default: '',
  },
  availability: {
    type: String,
    default: 'Flexible',
  },
  teaches: {
    type: [String],
    default: [],
  },
  learns: {
    type: [String],
    default: [],
  },
  experienceLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Beginner',
  },
  badge: {
    type: String,
    enum: ['🟢 Verified Mentor', '🟡 Community Verified', '🔵 Industry Certified', 'None'],
    default: 'None',
  },
  points: {
    type: Number,
    default: 0,
  },
  level: {
    type: Number,
    default: 1,
  },
  rank: {
    type: String,
    enum: ['Recruit', 'Contestant', 'Survivor', 'Finalist', 'VIP'],
    default: 'Recruit',
  },
  avatar: {
    type: String,
    default: 'avatar1',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Hash password before saving (Mongoose 7+: no next() in async hooks)
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with hashed
UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.models.User || mongoose.model('User', UserSchema);
export default User;
export { UserSchema };
