import express from 'express';
import { dbService } from '../js/dbService.js';

const router = express.Router();

// Get all requests for a user
router.get('/requests/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const requests = await dbService.getRequestsByUser(userId);
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new request (Initiate Tug of War)
router.post('/requests', async (req, res) => {
  try {
    const newRequest = await dbService.createRequest(req.body);
    res.status(201).json(newRequest);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update request status (Accept/Decline)
router.put('/requests/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const updatedRequest = await dbService.updateRequest(id, { status });
    if (!updatedRequest) return res.status(404).json({ error: 'Request not found' });
    res.json(updatedRequest);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all sessions for a user
router.get('/sessions/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const sessions = await dbService.getSessionsByUser(userId);
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Schedule a new swap session
router.post('/sessions', async (req, res) => {
  try {
    const newSession = await dbService.createSession(req.body);
    res.status(201).json(newSession);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update session (Mark Complete, Add summary, Cancel)
router.put('/sessions/:id', async (req, res) => {
  const { id } = req.params;
  const { status, agenda, learningPath, summary, rating, review, teacherId } = req.body;
  
  try {
    const updateData = {};
    if (status) updateData.status = status;
    if (agenda) updateData.agenda = agenda;
    if (learningPath) updateData.learningPath = learningPath;
    if (summary) updateData.summary = summary;
    if (rating !== undefined) updateData.rating = rating;
    if (review !== undefined) updateData.review = review;

    const updatedSession = await dbService.updateSession(id, updateData);
    if (!updatedSession) return res.status(404).json({ error: 'Session not found' });

    // If marked Completed, award points/rank levels to the teacher!
    if (status === 'Completed' && teacherId && rating > 0) {
      const teacher = await dbService.getUserById(teacherId);
      if (teacher) {
        // Formulate points: 50 points base + 10 points * star rating (e.g. 5 stars = 100 points)
        const earnedPoints = 50 + (rating * 10);
        const newPoints = (teacher.points || 0) + earnedPoints;
        
        // Calculate new level: 100 points per level
        const newLevel = Math.floor(newPoints / 100) + 1;
        
        // Calculate rank based on level
        let newRank = 'Recruit';
        if (newLevel >= 15) newRank = 'VIP';
        else if (newLevel >= 11) newRank = 'Finalist';
        else if (newLevel >= 7) newRank = 'Survivor';
        else if (newLevel >= 4) newRank = 'Contestant';

        await dbService.updateUser(teacherId, {
          points: newPoints,
          level: newLevel,
          rank: newRank
        });
      }
    }

    res.json(updatedSession);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
