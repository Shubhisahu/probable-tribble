import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import connectDB, { isConnected } from './config/db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import swapRoutes from './routes/swaps.js';
import aiRoutes from './routes/ai.js';
import { seedAtlasDB } from './js/dbService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/swaps', swapRoutes);
app.use('/api/ai', aiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    databaseConnected: isConnected,
    mode: isConnected ? 'Atlas Database' : 'Local JSON Fallback',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend in production (dist folder created by Vite build)
const __dirname = path.resolve();
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('SkillSwap MERN Backend is running on port ' + PORT);
  });
}

// Initialise Database Connection and Start Server
const startServer = async () => {
  await connectDB();
  
  // Seed Atlas if connected and database is empty
  await seedAtlasDB();
  
  app.listen(PORT, () => {
    console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

startServer();
