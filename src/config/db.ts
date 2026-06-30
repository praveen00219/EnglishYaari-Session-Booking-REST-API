import mongoose from 'mongoose';
import { env } from './env';

/**
 * Establishes the Mongoose connection. Called once during server bootstrap.
 * Connection lifecycle events are logged so issues are visible in the console.
 */
export async function connectDB(): Promise<void> {
  mongoose.connection.on('connected', () => {
    console.log('[db] MongoDB connected');
  });
  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err.message);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected');
  });

  await mongoose.connect(env.mongoUri);
}

/**
 * Closes the Mongoose connection. Used during graceful shutdown.
 */
export async function disconnectDB(): Promise<void> {
  await mongoose.connection.close();
}
