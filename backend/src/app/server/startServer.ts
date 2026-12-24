import { createServer } from 'http';
import type { Application } from 'express';
import { registerJobs } from '../composition/registerJobs';
import { connectDatabase, scheduleScoreBackfill } from '../bootstrap/connectDatabase';
import { initializeProviders } from '../bootstrap/initializeProviders';
import { createApp } from '../composition/createApp';
import { createRealtime } from '../composition/createRealtime';
import { registerWorkers } from '../composition/registerWorkers';
import { installGracefulShutdown } from './gracefulShutdown';
import { logStartupBanner } from './startupBanner';

/** Starts everything the live server runs and returns the Express app. */
export const startServer = (): Application => {
  const app = createApp();
  const httpServer = createServer(app);
  const io = createRealtime(httpServer);

  connectDatabase();
  scheduleScoreBackfill();
  initializeProviders();
  registerWorkers();
  installGracefulShutdown({ httpServer, io });

  const port = process.env.PORT || 5001;
  httpServer.listen(port, () => {
    logStartupBanner(port);
    registerJobs();
  });

  return app;
};
