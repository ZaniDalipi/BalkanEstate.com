import cors from 'cors';
import { apiLogger } from '../../utils/logger';
import { isDevelopment } from './environment';

const PRODUCTION_ORIGINS = ['https://balkanestateai.com', 'https://www.balkanestateai.com'];
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

/** The websites that may call the API with a visitor's cookies: ours, and those in ALLOWED_ORIGINS. */
const allowedOrigins = (): string[] => {
  const extra = (process.env.ALLOWED_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean);
  return [...new Set([...(isDevelopment ? [] : PRODUCTION_ORIGINS), ...extra])];
};

const isAllowed = (origins: string[], origin: string): boolean =>
  origins.includes(origin) || (isDevelopment && LOCAL_ORIGIN.test(origin));

export const getCorsConfig = () => {
  const origins = allowedOrigins();
  return cors({
    origin: (origin, callback) => {
      // No origin: not a browser on another website (an app, a webhook, a page of our own).
      const allowed = !origin || isAllowed(origins, origin);
      if (!allowed) apiLogger.warn(`CORS blocked origin: ${origin}`);
      // Not an error: that would lose the answer's headers. The browser refuses without them.
      callback(null, allowed);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Origin',
      'X-CSRF-Token',
      'X-Change-Confirmation',
      'X-Response-Key',
      // Valuation V2: owner token of an anonymous estimate, and replay protection for seller requests.
      'X-Valuation-Token',
      'Idempotency-Key',
    ],
    exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Per-Page', 'X-Request-ID', 'Retry-After'],
    maxAge: 86400, // 24 hours
  });
};

export const getSocketCorsConfig = () => {
  const origins: Array<string | RegExp> = allowedOrigins();
  return { origin: isDevelopment ? [...origins, LOCAL_ORIGIN] : origins, methods: ['GET', 'POST'], credentials: true };
};
