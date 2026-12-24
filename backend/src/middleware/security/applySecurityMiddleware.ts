import { Request, Response, NextFunction, Application } from 'express';
import crypto from 'crypto';
import { apiLogger } from '../../infrastructure/logging/logger';
import { hppProtection, mongoSanitization, xssSanitizer } from './requestSanitizers';
import { cspNonceMiddleware, enforceHttps, helmetConfig } from './securityHeaders';

/**
 * Request ID middleware
 * Adds a cryptographically random opaque ID to each request for tracking/debugging.
 * Uses crypto.randomUUID() — does not leak server timestamps or internal state.
 */
export const requestId = (req: Request, res: Response, next: NextFunction): void => {
  const id = crypto.randomUUID();
  req.headers['x-request-id'] = id;
  res.setHeader('X-Request-ID', id);
  next();
};

/**
 * Security logging middleware
 * Logs security-relevant events
 */
export const securityLogger = (req: Request, _res: Response, next: NextFunction): void => {
  // Log suspicious patterns
  const suspiciousPatterns: Array<{ pattern: RegExp; label: string }> = [
    { pattern: /(\.\.|\/\.)/, label: 'Path traversal' },
    { pattern: /<script/i, label: 'XSS attempt' },
    { pattern: /javascript:/i, label: 'XSS attempt' },
    { pattern: /\$where/i, label: 'NoSQL injection' },
    { pattern: /\$gt/i, label: 'NoSQL injection' },
    { pattern: /\$lt/i, label: 'NoSQL injection' },
  ];

  const requestData = JSON.stringify({ body: req.body, query: req.query, params: req.params });

  for (const { pattern, label } of suspiciousPatterns) {
    if (pattern.test(requestData) || pattern.test(req.path)) {
      apiLogger.warn(
        `[SECURITY] Suspicious request detected: ${label} | IP: ${req.ip} | Path: ${req.path} | Method: ${req.method}`
      );
      break;
    }
  }

  next();
};

/**
 * Apply all security middleware to Express app
 */
export const applySecurityMiddleware = (app: Application): void => {

  // Note: CORS is applied earlier in server.ts (before all other middleware)
  // to ensure preflight OPTIONS requests always get proper headers.

  // 1. Enforce HTTPS in production
  app.use(enforceHttps);

  // 2. Request ID (for tracking)
  app.use(requestId);

  // 3. CSP nonce generation (must come before Helmet)
  app.use(cspNonceMiddleware);

  // 4. Helmet security headers (uses nonce from res.locals.cspNonce)
  app.use(helmetConfig);

  // 4. HPP protection
  app.use(hppProtection);

  // 5. MongoDB sanitization
  app.use(mongoSanitization);

  // 6. XSS sanitization - enabled globally for security
  app.use(xssSanitizer);

  // 7. Security logging
  app.use(securityLogger);

  // 8. General rate limiting (applied to /api routes in server.ts)
  // Rate limiting is applied per-route for more granular control

};
