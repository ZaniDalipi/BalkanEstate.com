import compression from 'compression';
import cookieParser from 'cookie-parser';
import { type Application } from 'express';
import morgan from 'morgan';
import { setupSwagger } from '../../config/swagger';
import { setupSentry } from '../../infrastructure/monitoring/sentry';
import { apiCache } from '../../middleware/cache';
import { csrfCookie, csrfValidation } from '../../middleware/csrf';
import { encryptResponse } from '../../middleware/encryptResponse';
import { safeErrorResponses } from '../../middleware/errorHandler';
import { applyBodyParsers, applyRequestSanitizers, applySecurityMiddleware, getCorsConfig, xssSanitizer } from '../../middleware/security';
import { limiterFor } from '../../infrastructure/rateLimiting';
import { trustedProxyHops } from '../../infrastructure/security/clientIp';
import { healthHandler } from './health';

/** Middleware every request passes through, whatever its path. */
export const registerGlobalMiddleware = (app: Application): void => {
  // Trust reverse proxy (required in production behind nginx/load balancer)
  app.set('trust proxy', trustedProxyHops());

  // CORS must be the absolute first middleware so preflight OPTIONS requests
  // always get proper headers before any other middleware can interfere
  app.use(getCorsConfig());

  setupSentry(app);

  // Security headers, request id and client IP
  applySecurityMiddleware(app);

  // Before the body is read, so a flood is turned away cheaply.
  app.use('/api', limiterFor('general'));

  // Body parser & cookie parser
  applyBodyParsers(app);
  app.use(cookieParser());

  // Needs the parsed body, so it comes after the parsers.
  applyRequestSanitizers(app);

  if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  app.use(compression());

  // Response encryption (activates only when client sends X-Response-Key header)
  app.use(encryptResponse);

  // After it, so an error body is cleaned before it is encrypted.
  app.use(safeErrorResponses);

  // API docs expose endpoint schemas and could aid attackers: never in production
  if (process.env.NODE_ENV !== 'production') {
    setupSwagger(app);
  }
};

/** Middleware of every /api request: limits, CSRF, sanitizing, caching. */
export const registerApiMiddleware = (app: Application): void => {
  // CSRF protection: set token cookie on every response, validate on mutations.
  // IMPORTANT: csrfCookie must run BEFORE any /api route handlers (including
  // /api/health) so that the frontend CSRF bootstrap via GET /api/health actually
  // receives the Set-Cookie header.
  app.use('/api', csrfCookie);
  app.use('/api', csrfValidation);

  // For the frontend CSRF bootstrap (ensureCsrfToken). Registered AFTER
  // csrfCookie so the response includes Set-Cookie: __csrf=...
  app.get('/api/health', healthHandler);

  app.use('/api', xssSanitizer);

  // API caching for GET requests (public data only)
  app.use('/api', apiCache);
};
