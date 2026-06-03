import express from 'express';
import { dbService, seedAtlasDB } from '../js/dbService.js';

const router = express.Router();

// Seed database on demand
router.post('/seed', async (req, res) => {
  try {
    await seedAtlasDB();
    res.json({ message: 'Seeding initialized successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to seed database: ' + error.message });
  }
});

// Get all users
router.get('/', async (req, res) => {
  try {
    const users = await dbService.getUsers();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single user by email (used as simple login mechanism for demo)
router.get('/login/:email', async (req, res) => {
  const { email } = req.params;
  try {
    let user = await dbService.getUserByEmail(email);
    if (!user) {
      // If user doesn't exist, create a default active session user for demo purposes
      user = await dbService.createUser({
        name: email.split('@')[0],
        email: email,
        bio: 'Coding student seeking design and communication skills.',
        teaches: ['Java', 'HTML/CSS'],
        learns: ['Figma', 'UI/UX Design', 'Public Speaking'],
        experienceLevel: 'Beginner',
        badge: 'None',
        avatar: 'avatar1',
      });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by ID
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const user = await dbService.getUserById(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new user profile (Onboarding)
router.post('/', async (req, res) => {
  try {
    const newUser = await dbService.createUser(req.body);
    res.status(201).json(newUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user profile (Points, badge verification, details)
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const updatedUser = await dbService.updateUser(id, req.body);
    if (!updatedUser) return res.status(404).json({ error: 'User not found' });
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
