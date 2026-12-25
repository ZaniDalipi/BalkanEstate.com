import rateLimit, { ipKeyGenerator, type RateLimitRequestHandler } from 'express-rate-limit';
import type { Request } from 'express';
import { recordSecurityEvent } from '../audit/securityEvents';
import { clientIpOf } from '../security/clientIp';
import { rateLimitStore } from './redisStore';
import { parseRateLimits, RATE_RULES, type RateRule, type RateRuleName } from './rules';

const accountOf = (req: Request): string | undefined => {
  const user = req.user as { _id?: unknown; id?: unknown } | undefined;
  const id = user?._id ?? user?.id;
  return id ? String(id) : undefined;
};

const keyFor = (per: RateRule['per'], req: Request): string => {
  const account = per === 'account' ? accountOf(req) : undefined;
  // An IPv6 visitor owns a whole network, so the network is counted.
  return account ? `account:${account}` : ipKeyGenerator(clientIpOf(req));
};

const isRead = (req: Request): boolean => ['GET', 'HEAD', 'OPTIONS'].includes(req.method);

const buildLimiter = (name: RateRuleName): RateLimitRequestHandler => {
  const { windowMs, max, per, counts, message, except = [] }: RateRule = RATE_RULES[name];
  const limit = parseRateLimits(process.env.RATE_LIMITS)[name] ?? max;
  const env = process.env.NODE_ENV;
  const off = !env || env === 'development' || env === 'test';
  return rateLimit({
    windowMs,
    limit,
    store: rateLimitStore(name),
    passOnStoreError: true,
    standardHeaders: false, // The limits are nobody's business; Retry-After below is enough.
    legacyHeaders: false,
    skipSuccessfulRequests: counts === 'failures',
    skip: (req) => off || (counts === 'writes' && isRead(req)) || except.some((path) => req.path.startsWith(path)),
    keyGenerator: (req) => keyFor(per, req),
    handler: (req, res) => {
      const { used = 0, resetTime } = (req as Request & { rateLimit?: { used?: number; resetTime?: Date } }).rateLimit ?? {};
      // Written down once per window, so a flood does not flood the log too.
      if (used === limit + 1) recordSecurityEvent({ type: 'rate_limit.reached', userId: accountOf(req), req, details: { rule: name, limit } });
      const retryAfter = Math.max(1, Math.ceil(((resetTime?.getTime() ?? Date.now() + windowMs) - Date.now()) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({ success: false, code: 'RATE_LIMITED', error: 'Too many requests', message, retryAfter });
    },
    validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
  });
};

const limiters = new Map<RateRuleName, RateLimitRequestHandler>();

/**
 * The limiter for one rule; routes that name the same rule share its counters,
 * and so do all instances when REDIS_URL is set. When Redis cannot be reached
 * the request goes through. Off in development and in tests, unless the module
 * is loaded for another NODE_ENV.
 */
export const limiterFor = (name: RateRuleName): RateLimitRequestHandler => {
  const limiter = limiters.get(name) ?? buildLimiter(name);
  limiters.set(name, limiter);
  return limiter;
};
