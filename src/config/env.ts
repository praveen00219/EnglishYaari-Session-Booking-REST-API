import dotenv from 'dotenv';

dotenv.config();

/**
 * Reads and validates environment variables once at startup.
 * Throws immediately if a required variable is missing so the process
 * fails fast instead of crashing later on first DB use.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGO_URI'),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  },
} as const;
