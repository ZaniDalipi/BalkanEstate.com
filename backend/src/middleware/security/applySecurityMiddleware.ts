import { Request, Response, NextFunction, Application } from 'express';
import crypto from 'crypto';
import { apiLogger } from '../../infrastructure/logging/logger';
import { clientIpMiddleware } from '../../infrastructure/security/clientIp';
import { hppProtection, mongoSanitization, stableQuery } from './requestSanitizers';
import { cspNonceMiddleware, enforceHttps, helmetConfig, permissionsPolicy } from './securityHeaders';

/**
 * Gives every request a random id: in the logs, in the security events and in
 * the X-Request-ID answer header, so a report from a user can be found again.
 */
export const requestId = (req: Request, res: Response, next: NextFunction): void => {
  const id = crypto.randomUUID();
  req.headers['x-request-id'] = id;
  res.setHeader('X-Request-ID', id);
  next();
};

const SUSPICIOUS_ADDRESS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /(\.\.|\/\.)/, label: 'Path traversal' },
  { pattern: /<script|javascript:/i, label: 'Script in address' },
  { pattern: /\$(?:where|gt|gte|lt|lte|ne|regex|expr|function)\b/i, label: 'Database operator in address' },
];

/** Notes odd addresses. The query itself is not written down: it may hold a token. */
export const securityLogger = (req: Request, _res: Response, next: NextFunction): void => {
  const address = `${req.path} ${JSON.stringify(req.query)}`;
  const match = SUSPICIOUS_ADDRESS.find(({ pattern }) => pattern.test(address));
  if (match) {
    apiLogger.warn(`[SECURITY] Suspicious request: ${match.label} | IP: ${req.ip} | Path: ${req.path} | Method: ${req.method}`);
  }
  next();
};

/** Before the body is read: who is calling, and the answer's headers. */
export const applySecurityMiddleware = (app: Application): void => {
  // CORS is applied earlier in server.ts so preflight requests always get their headers.
  app.use(clientIpMiddleware);
  app.use(enforceHttps);
  app.use(requestId);
  // The nonce must exist before Helmet writes the policy.
  app.use(cspNonceMiddleware);
  app.use(helmetConfig);
  app.use(permissionsPolicy);
};

/** After the body parsers: these look at what was sent. */
export const applyRequestSanitizers = (app: Application): void => {
  app.use(stableQuery);
  app.use(hppProtection);
  app.use(mongoSanitization);
  app.use(securityLogger);
};
