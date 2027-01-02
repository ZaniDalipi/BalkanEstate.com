import type { Application } from 'express';
import { attachSentryErrorHandler } from '../../infrastructure/monitoring/sentry';
import { uploadErrorHandler } from '../../middleware/uploadErrors';
import { errorHandler } from '../../middleware/errorHandler';

/** Error handlers, after every route. */
export const registerErrorHandlers = (app: Application): void => {
  // Sentry error handler (must be before other error handlers)
  attachSentryErrorHandler(app);

  // Upload errors (multer) -> 4xx with an actionable message, so they never fall
  // through to the generic 500 handler below.
  app.use(uploadErrorHandler);

  app.use(errorHandler);
};
