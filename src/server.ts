import { Server } from 'http';
import app from './app';
import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';

let server: Server;

async function bootstrap(): Promise<void> {
  await connectDB();
  server = app.listen(env.port, () => {
    console.log(`[server] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

/**
 * Gracefully closes the HTTP server and DB connection before exiting.
 */
async function shutdown(signal: string): Promise<void> {
  console.log(`[server] ${signal} received, shutting down...`);
  if (server) {
    server.close();
  }
  await disconnectDB();
  process.exit(0);
}

bootstrap().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason);
});

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
