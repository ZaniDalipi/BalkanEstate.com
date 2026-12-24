import type { Server as HttpServer } from 'http';
import mongoose from 'mongoose';
import { getTasks } from 'node-cron';
import type { Server as SocketServer } from 'socket.io';
import { serverLogger } from '../../infrastructure/logging/logger';

/** Longer than a normal request, shorter than Docker's or Render's kill delay. */
const FORCE_EXIT_MS = 9_000;

interface Resources {
  httpServer: HttpServer;
  io: SocketServer;
}

/**
 * Stops taking work and lets running requests finish: cron schedules, sockets,
 * the HTTP server (closed with the sockets), then the database connection.
 */
export const closeResources = async ({ httpServer, io }: Resources): Promise<void> => {
  await Promise.all([...getTasks().values()].map(task => task.stop()));
  httpServer.closeIdleConnections();
  await io.close();
  await mongoose.disconnect();
};

/** Closes everything on SIGTERM (a deploy) or SIGINT (Ctrl+C), once. */
export const installGracefulShutdown = (resources: Resources): void => {
  let closing = false;

  const shutDown = async (signal: NodeJS.Signals): Promise<void> => {
    if (closing) return;
    closing = true;
    serverLogger.info(`🛑 ${signal} received, shutting down`);

    setTimeout(() => {
      serverLogger.warn('⚠️ Shutdown took too long, exiting now');
      process.exit(1);
    }, FORCE_EXIT_MS).unref();

    try {
      await closeResources(resources);
      serverLogger.info('👋 Shutdown complete');
      process.exit(0);
    } catch (error) {
      serverLogger.error('Shutdown failed:', error);
      process.exit(1);
    }
  };

  process.on('SIGTERM', shutDown);
  process.on('SIGINT', shutDown);
};
