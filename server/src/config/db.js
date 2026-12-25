import mongoose from 'mongoose';
import env from './env.js';

/**
 * Establishes connection to MongoDB Atlas using Mongoose.
 */
const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not configured in environment variables.');
  }

  const conn = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  if (env.nodeEnv !== 'test') {
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }

  return conn;
};

export default connectDB;
