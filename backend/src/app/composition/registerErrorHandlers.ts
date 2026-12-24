import type { Application, NextFunction, Request, Response } from 'express';
import { attachSentryErrorHandler } from '../../infrastructure/monitoring/sentry';
import { uploadErrorHandler } from '../../middleware/uploadErrors';
import { serverLogger } from '../../infrastructure/logging/logger';

/** Error handlers, after every route. */
export const registerErrorHandlers = (app: Application): void => {
  // Sentry error handler (must be before other error handlers)
  attachSentryErrorHandler(app);

  // Upload errors (multer) -> 4xx with an actionable message, so they never fall
  // through to the generic 500 handler below.
  app.use(uploadErrorHandler);

  // Error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    serverLogger.error('❌ Error:', err);

    const statusCode = err.statusCode || 500;

    // SECURITY: In production, never expose raw error messages — they may contain
    // MongoDB details, file paths, or other internal info. Only show them in development.
    const isDev = process.env.NODE_ENV === 'development';
    const message = isDev ? (err.message || 'Internal server error') : 'Internal server error';

    res.status(statusCode).json({
      message,
      ...(isDev && { stack: err.stack }),
    });
  });
};
