import cors from 'cors';
import { apiLogger } from '../../infrastructure/logging/logger';
import { isDevelopment } from './environment';

/**
 * Configure CORS for production
 */
export const getCorsConfig = () => {
  // Parse allowed origins from environment
  const allowedOriginsEnv = process.env.ALLOWED_ORIGINS || '';
  const allowedOrigins = allowedOriginsEnv
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

  // Default allowed origins
  const defaultOrigins = isDevelopment
    ? [
        'http://localhost:5173',
        'http://localhost:3000',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:3000',
      ]
    : [
        'https://balkanestateai.com',
        'https://www.balkanestateai.com',
      ];

  const origins = [...new Set([...defaultOrigins, ...allowedOrigins])];

  return cors({
    origin: (origin, callback) => {
      // In production, only allow requests with no origin for non-browser clients
      // (mobile apps, webhooks). These are further protected by auth middleware.
      if (!origin) {
        callback(null, true);
        return;
      }

      if (origins.includes(origin)) {
        callback(null, true);
      } else if (isDevelopment) {
        // In development, allow any localhost origin
        if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
          callback(null, true);
        } else {
          // Use callback(null, false) instead of callback(new Error(...)) to avoid
          // triggering Express error handler which strips CORS headers from the response
          apiLogger.warn(`CORS blocked origin: ${origin}`);
          callback(null, false);
        }
      } else {
        apiLogger.warn(`CORS blocked origin: ${origin}`);
        callback(null, false);
      }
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
      'X-Response-Key',
      // Valuation V2: owner token of an anonymous estimate, and replay protection for seller requests.
      'X-Valuation-Token',
      'Idempotency-Key',
    ],
    exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Per-Page'],
    maxAge: 86400, // 24 hours
  });
};

/**
 * Get Socket.IO CORS config
 */
export const getSocketCorsConfig = () => {
  const allowedOriginsEnv = process.env.ALLOWED_ORIGINS || '';
  const allowedOrigins = allowedOriginsEnv
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

  const defaultOrigins = isDevelopment
    ? ['http://localhost:5173', 'http://localhost:3000']
    : ['https://balkanestateai.com', 'https://www.balkanestateai.com'];

  return {
    origin: [...new Set([...defaultOrigins, ...allowedOrigins])],
    methods: ['GET', 'POST'],
    credentials: true,
  };
};
