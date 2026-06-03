import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

let isConnected = false;

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillswap';
  
  // Set bufferCommands to false so queries fail fast if disconnected rather than hanging
  mongoose.set('bufferCommands', false);

  try {
    console.log('Attempting connection to MongoDB Atlas...');
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
    });
    isConnected = true;
    console.log('MongoDB Atlas Connected Successfully.');
  } catch (error) {
    console.error('MongoDB Connection Failed. Active DB Fallback to local JSON storage.');
    console.error(error.message);
    isConnected = false;
  }
};

export { connectDB, isConnected };
export default connectDB;
