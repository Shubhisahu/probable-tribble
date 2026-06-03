import fs from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Request from '../models/Request.js';
import Session from '../models/Session.js';

const FALLBACK_FILE_PATH = path.resolve('db_fallback.json');

// Check if mongoose is actually connected
const checkMongoConnection = () => {
  return mongoose.connection.readyState === 1;
};

// Seed initial fallback data
const seedFallbackData = async () => {
  const seed = {
    users: [
      {
        _id: '665f80b2a759048a12345601',
        name: 'Arjun Sharma',
        email: 'arjun@aitr.edu.in',
        bio: 'Placed at Google. Love helping juniors crack FAANG interviews. Strong in ML, Python, and C++.',
        linkedin: 'https://linkedin.com/in/arjun-sharma',
        availability: 'Weekends only',
        teaches: ['Python', 'Machine Learning', 'C++'],
        learns: ['UI/UX Design', 'React'],
        experienceLevel: 'Advanced',
        badge: '🟢 Verified Mentor',
        points: 450,
        level: 12,
        rank: 'Survivor',
        avatar: 'avatar1',
      },
      {
        _id: '665f80b2a759048a12345602',
        name: 'Priya Patel',
        email: 'priya@aitr.edu.in',
        bio: 'Full-stack developer. Expert in React, Node.js, and Cloud architectures.',
        linkedin: 'https://linkedin.com/in/priya-patel',
        availability: 'Weekdays post 5 PM',
        teaches: ['React', 'Web Development', 'Node.js'],
        learns: ['Guitar', 'Figma'],
        experienceLevel: 'Advanced',
        badge: '🟢 Verified Mentor',
        points: 220,
        level: 8,
        rank: 'Contestant',
        avatar: 'avatar2',
      },
      {
        _id: '665f80b2a759048a12345603',
        name: 'Neel Mukherjee',
        email: 'neel@aitr.edu.in',
        bio: 'Backend enthusiast. Proficient in Node.js, Express, Docker, and AWS.',
        linkedin: 'https://linkedin.com/in/neel-m',
        availability: 'Tuesdays & Thursdays',
        teaches: ['Node.js', 'Express', 'Docker'],
        learns: ['Data Science', 'Machine Learning'],
        experienceLevel: 'Intermediate',
        badge: '🔵 Industry Certified',
        points: 310,
        level: 10,
        rank: 'Survivor',
        avatar: 'avatar3',
      },
      {
        _id: '665f80b2a759048a12345604',
        name: 'Harsh Vardhan',
        email: 'harsh@aitr.edu.in',
        bio: 'Deep learning engineer. Working on advanced AI/ML models at a local startup.',
        linkedin: 'https://linkedin.com/in/harsh-v',
        availability: 'Saturdays 10 AM - 4 PM',
        teaches: ['Deep Learning', 'PyTorch', 'Data Science'],
        learns: ['Public Speaking', 'React'],
        experienceLevel: 'Advanced',
        badge: '🟢 Verified Mentor',
        points: 150,
        level: 5,
        rank: 'Contestant',
        avatar: 'avatar4',
      },
      {
        _id: '665f80b2a759048a12345605',
        name: 'Rohit Agarwal',
        email: 'rohit@aitr.edu.in',
        bio: 'Flutter developer. Built 4 apps currently live on Google Play.',
        linkedin: 'https://linkedin.com/in/rohit-a',
        availability: 'Flexible',
        teaches: ['Flutter', 'Dart', 'App Development'],
        learns: ['Node.js', 'AWS'],
        experienceLevel: 'Intermediate',
        badge: '🟡 Community Verified',
        points: 180,
        level: 6,
        rank: 'Contestant',
        avatar: 'avatar5',
      },
      {
        _id: '665f80b2a759048a12345606',
        name: 'Piyush Jain',
        email: 'piyush@aitr.edu.in',
        bio: 'Data Scientist. Statistics and ML foundation. Can help you with math.',
        linkedin: 'https://linkedin.com/in/piyush-j',
        availability: 'Wednesdays after 2 PM',
        teaches: ['Data Science', 'Python', 'Statistics'],
        learns: ['Node.js', 'Web Development'],
        experienceLevel: 'Advanced',
        badge: '🟢 Verified Mentor',
        points: 90,
        level: 3,
        rank: 'Recruit',
        avatar: 'avatar6',
      },
    ],
    requests: [],
    sessions: [],
  };
  await fs.writeFile(FALLBACK_FILE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
  return seed;
};

// Read fallback JSON
const readFallback = async () => {
  try {
    const data = await fs.readFile(FALLBACK_FILE_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // If file doesn't exist, create it with seed data
    return await seedFallbackData();
  }
};

// Write fallback JSON
const writeFallback = async (data) => {
  await fs.writeFile(FALLBACK_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
};

// Ensure database is seeded on Atlas if empty
export const seedAtlasDB = async () => {
  if (!checkMongoConnection()) return;
  try {
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('Seeding initial profiles to MongoDB Atlas...');
      const fallback = await readFallback();
      // Remove local _id strings so Atlas auto-generates ObjectIds if needed,
      // but keeping them is fine for Mongoose. Let's insert them directly.
      await User.insertMany(fallback.users);
      console.log('Atlas seeding complete.');
    }
  } catch (error) {
    console.error('Failed to seed MongoDB Atlas:', error.message);
  }
};

// API Services
export const dbService = {
  // === USER OPERATIONS ===
  getUsers: async () => {
    if (checkMongoConnection()) {
      return await User.find({}).sort({ createdAt: -1 });
    } else {
      const db = await readFallback();
      return db.users;
    }
  },

  getUserById: async (id) => {
    if (checkMongoConnection()) {
      return await User.findById(id);
    } else {
      const db = await readFallback();
      return db.users.find(u => u._id === id) || null;
    }
  },

  getUserByEmail: async (email) => {
    if (checkMongoConnection()) {
      return await User.findOne({ email });
    } else {
      const db = await readFallback();
      return db.users.find(u => u.email === email) || null;
    }
  },

  createUser: async (userData) => {
    if (checkMongoConnection()) {
      const user = new User(userData);
      return await user.save();
    } else {
      const db = await readFallback();
      const newUser = {
        _id: new mongoose.Types.ObjectId().toString(),
        points: 0,
        level: 1,
        rank: 'Recruit',
        badge: 'None',
        createdAt: new Date().toISOString(),
        ...userData,
      };
      db.users.push(newUser);
      await writeFallback(db);
      return newUser;
    }
  },

  updateUser: async (id, updateData) => {
    if (checkMongoConnection()) {
      return await User.findByIdAndUpdate(id, updateData, { new: true });
    } else {
      const db = await readFallback();
      const idx = db.users.findIndex(u => u._id === id);
      if (idx !== -1) {
        db.users[idx] = { ...db.users[idx], ...updateData };
        await writeFallback(db);
        return db.users[idx];
      }
      return null;
    }
  },

  // === SWAP REQUEST OPERATIONS ===
  getRequests: async () => {
    if (checkMongoConnection()) {
      return await Request.find({}).populate('senderId').populate('receiverId');
    } else {
      const db = await readFallback();
      // Populate mock data
      return db.requests.map(req => ({
        ...req,
        senderId: db.users.find(u => u._id === req.senderId) || req.senderId,
        receiverId: db.users.find(u => u._id === req.receiverId) || req.receiverId,
      }));
    }
  },

  getRequestsByUser: async (userId) => {
    if (checkMongoConnection()) {
      return await Request.find({
        $or: [{ senderId: userId }, { receiverId: userId }]
      }).populate('senderId').populate('receiverId');
    } else {
      const db = await readFallback();
      const filtered = db.requests.filter(req => req.senderId === userId || req.receiverId === userId);
      return filtered.map(req => ({
        ...req,
        senderId: db.users.find(u => u._id === req.senderId) || req.senderId,
        receiverId: db.users.find(u => u._id === req.receiverId) || req.receiverId,
      }));
    }
  },

  createRequest: async (reqData) => {
    if (checkMongoConnection()) {
      const request = new Request(reqData);
      return await (await request.save()).populate('senderId receiverId');
    } else {
      const db = await readFallback();
      const newRequest = {
        _id: new mongoose.Types.ObjectId().toString(),
        status: 'Pending',
        createdAt: new Date().toISOString(),
        ...reqData,
      };
      db.requests.push(newRequest);
      await writeFallback(db);
      
      // Return populated version
      return {
        ...newRequest,
        senderId: db.users.find(u => u._id === newRequest.senderId),
        receiverId: db.users.find(u => u._id === newRequest.receiverId),
      };
    }
  },

  updateRequest: async (id, updateData) => {
    if (checkMongoConnection()) {
      return await Request.findByIdAndUpdate(id, updateData, { new: true }).populate('senderId receiverId');
    } else {
      const db = await readFallback();
      const idx = db.requests.findIndex(r => r._id === id);
      if (idx !== -1) {
        db.requests[idx] = { ...db.requests[idx], ...updateData };
        await writeFallback(db);
        return {
          ...db.requests[idx],
          senderId: db.users.find(u => u._id === db.requests[idx].senderId),
          receiverId: db.users.find(u => u._id === db.requests[idx].receiverId),
        };
      }
      return null;
    }
  },

  // === SESSION OPERATIONS ===
  getSessions: async () => {
    if (checkMongoConnection()) {
      return await Session.find({}).populate('senderId').populate('receiverId').populate('requestId');
    } else {
      const db = await readFallback();
      return db.sessions.map(s => ({
        ...s,
        senderId: db.users.find(u => u._id === s.senderId) || s.senderId,
        receiverId: db.users.find(u => u._id === s.receiverId) || s.receiverId,
        requestId: db.requests.find(r => r._id === s.requestId) || s.requestId,
      }));
    }
  },

  getSessionsByUser: async (userId) => {
    if (checkMongoConnection()) {
      return await Session.find({
        $or: [{ senderId: userId }, { receiverId: userId }]
      }).populate('senderId').populate('receiverId').populate('requestId');
    } else {
      const db = await readFallback();
      const filtered = db.sessions.filter(s => s.senderId === userId || s.receiverId === userId);
      return filtered.map(s => ({
        ...s,
        senderId: db.users.find(u => u._id === s.senderId) || s.senderId,
        receiverId: db.users.find(u => u._id === s.receiverId) || s.receiverId,
        requestId: db.requests.find(r => r._id === s.requestId) || s.requestId,
      }));
    }
  },

  createSession: async (sessionData) => {
    if (checkMongoConnection()) {
      const session = new Session(sessionData);
      return await (await session.save()).populate('senderId receiverId');
    } else {
      const db = await readFallback();
      const newSession = {
        _id: new mongoose.Types.ObjectId().toString(),
        status: 'Scheduled',
        createdAt: new Date().toISOString(),
        summary: { keyConcepts: [], actionItems: [], resources: [], homework: [] },
        rating: 0,
        review: '',
        ...sessionData,
      };
      db.sessions.push(newSession);
      await writeFallback(db);
      
      return {
        ...newSession,
        senderId: db.users.find(u => u._id === newSession.senderId),
        receiverId: db.users.find(u => u._id === newSession.receiverId),
      };
    }
  },

  updateSession: async (id, updateData) => {
    if (checkMongoConnection()) {
      return await Session.findByIdAndUpdate(id, updateData, { new: true }).populate('senderId receiverId');
    } else {
      const db = await readFallback();
      const idx = db.sessions.findIndex(s => s._id === id);
      if (idx !== -1) {
        db.sessions[idx] = { ...db.sessions[idx], ...updateData };
        await writeFallback(db);
        return {
          ...db.sessions[idx],
          senderId: db.users.find(u => u._id === db.sessions[idx].senderId),
          receiverId: db.users.find(u => u._id === db.sessions[idx].receiverId),
        };
      }
      return null;
    }
  },
};
