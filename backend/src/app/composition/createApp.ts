import express, { type Application } from 'express';
import { composeModules } from './composeModules';
import { registerErrorHandlers } from './registerErrorHandlers';
import { registerFrontend } from './registerFrontend';
import { registerApiMiddleware, registerGlobalMiddleware } from './registerMiddleware';
import { registerApiRoutes, registerRootRoutes } from './registerRoutes';

/**
 * Builds the Express application: middleware, routes and error handlers, in the
 * one order they must run in. Nothing is started here — no database connection,
 * jobs, sockets or port — so tests can build the real app and stay offline.
 */
export const createApp = (): Application => {
  composeModules();

  const app = express();

  registerGlobalMiddleware(app);
  registerRootRoutes(app);
  registerApiMiddleware(app);
  registerApiRoutes(app);
  registerFrontend(app);
  registerErrorHandlers(app);

  return app;
};
