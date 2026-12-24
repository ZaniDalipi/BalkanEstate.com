import compression from 'compression';
import cookieParser from 'cookie-parser';
import express, { type Application } from 'express';
import morgan from 'morgan';
import { setupSwagger } from '../../config/swagger';
import { setupSentry } from '../../infrastructure/monitoring/sentry';
import { apiCache } from '../../middleware/cache';
import { csrfCookie, csrfValidation } from '../../middleware/csrf';
import { encryptResponse } from '../../middleware/encryptResponse';
import { applySecurityMiddleware, bodyOperatorSanitizer, generalRateLimiter, getCorsConfig, xssSanitizer } from '../../middleware/security';
import { healthHandler } from './health';

/** Middleware every request passes through, whatever its path. */
export const registerGlobalMiddleware = (app: Application): void => {
  // Trust reverse proxy (required in production behind nginx/load balancer)
  app.set('trust proxy', 1);

  // CORS must be the absolute first middleware so preflight OPTIONS requests
  // always get proper headers before any other middleware can interfere
  app.use(getCorsConfig());

  setupSentry(app);

  // Security headers and request sanitizing
  applySecurityMiddleware(app);

  // Body parser & cookie parser
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(bodyOperatorSanitizer);
  app.use(cookieParser());

  if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  app.use(compression());

  // Response encryption (activates only when client sends X-Response-Key header)
  app.use(encryptResponse);

  // API docs expose endpoint schemas and could aid attackers: never in production
  if (process.env.NODE_ENV !== 'production') {
    setupSwagger(app);
  }
};

/** Middleware of every /api request: limits, CSRF, sanitizing, caching. */
export const registerApiMiddleware = (app: Application): void => {
  app.use('/api', generalRateLimiter);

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
