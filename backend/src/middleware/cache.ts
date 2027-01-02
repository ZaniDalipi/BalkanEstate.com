/**
 * API response cache: which answers are cached, for whom and for how long.
 * The answers themselves are kept by infrastructure/cache/responseCache.ts.
 */

import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { cacheStore } from '../infrastructure/cache/responseCache';

// ── Cache Config ──────────────────────────────────────────────────

const cacheConfig: Record<string, number> = {
  '/api/cities': 15 * 60 * 1000,
  '/api/market-pages': 10 * 60 * 1000,
  '/api/market-prices': 60 * 60 * 1000,
  '/api/agencies': 5 * 60 * 1000,
  '/api/agents': 5 * 60 * 1000,
  '/api/properties': 10 * 1000,
  '/api/products': 30 * 1000,
  '/api/promotions/tiers': 30 * 1000,
  '/api/promotion-plans': 30 * 1000,
  '/api/coupons/public': 5 * 60 * 1000,
  '/api/neighborhood-insights': 20 * 60 * 1000,
  '/api/geocoding': 20 * 60 * 1000,
  '/api/city-market-data': 60 * 60 * 1000,
  // Admin-curated and rarely changed; every admin write invalidates this
  // prefix, so a longer TTL costs nothing in staleness.
  '/api/city-showcase': 5 * 60 * 1000,
  '/api/sales-history': 30 * 60 * 1000,
  '/api/site-content': 5 * 60 * 1000,
};

// ── Helpers ───────────────────────────────────────────────────────

const generateCacheKey = (req: Request): string => {
  const baseUrl = req.baseUrl + req.path;
  const sortedQuery = Object.keys(req.query)
    .sort()
    .reduce((acc: any, key) => {
      acc[key] = req.query[key];
      return acc;
    }, {});
  const queryString = JSON.stringify(sortedQuery);
  return `${req.method}:${audienceOf(req)}:${baseUrl}:${queryString}`;
};

/**
 * Who a cached answer belongs to. Visitors share one copy. A signed-in request
 * gets a copy of its own, keyed by a hash of its token: the answer to a
 * signed-in request can hold that person's own data, so it must never be
 * handed to somebody else. (It used to be keyed just "auth", which served one
 * user's answer to the next signed-in user for the length of the TTL.)
 */
const audienceOf = (req: Request): string => {
  const authorization = req.headers.authorization;
  if (!authorization) return 'public';
  return `auth-${crypto.createHash('sha256').update(authorization).digest('hex').slice(0, 32)}`;
};

/**
 * What the browser may do with the answer.
 *
 * A visitor's copy may be reused until it expires. A signed-in user changes
 * things (renews a listing, moves it, marks it sold) and reads them straight
 * back: the server forgets its copy on every such change, but it cannot reach
 * into the browser's cache, so the browser must ask each time (`no-cache`).
 * That is still cheap: an unchanged answer is a 304 from the ETag.
 */
const cacheControlFor = (req: Request, maxAgeSeconds: number): string =>
  req.headers.authorization
    ? 'private, no-cache'
    : `private, max-age=${maxAgeSeconds}, must-revalidate`;

const generateETag = (data: any): string => {
  const str = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `"${Math.abs(hash).toString(16)}"`;
};

const getCacheTTL = (path: string): number | null => {
  for (const [pattern, ttl] of Object.entries(cacheConfig)) {
    if (path.startsWith(pattern)) return ttl;
  }
  return null;
};

// Routes that should NOT be cached (personalized data)
const cacheBlacklist = [
  '/api/favorites',
  '/api/saved-agents',
  '/api/saved-searches',
  '/api/conversations',
  '/api/notifications',
  '/api/promotions',
  '/api/subscriptions',
  '/api/payments',
  '/api/auth/me',
  '/api/analytics',
];

/**
 * Paths that answer "mine": /my/listings, /me, /my-agency ... wherever they
 * are mounted. Always read fresh, and never kept by the browser either.
 */
const PERSONAL_PATH = /\/(my|me|mine)(\/|-|$)/;

export const isPersonalPath = (path: string): boolean => PERSONAL_PATH.test(path);

const isBlacklisted = (path: string): boolean => {
  return isPersonalPath(path) || cacheBlacklist.some(pattern => path.includes(pattern));
};

// In-memory store cleanup (Redis handles TTL natively)
if (process.env.NODE_ENV !== 'test' && !process.env.REDIS_URL) {
  setInterval(async () => {
    const now = Date.now();
    const allKeys = await cacheStore.keys();
    for (const key of allKeys) {
      const entry = await cacheStore.get(key);
      if (entry) {
        const path = key.split(':')[2] || '';
        const ttl = getCacheTTL(path) || 60000;
        if (now - entry.timestamp > ttl) {
          await cacheStore.delete(key);
        }
      }
    }
  }, 60 * 1000);
}

// ── Middleware ─────────────────────────────────────────────────────

export const apiCache = (req: Request, res: Response, next: NextFunction): void => {
  if (req.method !== 'GET') {
    next();
    return;
  }

  const path = req.baseUrl + req.path;
  const ttl = getCacheTTL(path);

  // Nothing below keeps this answer. What a signed-in person reads is not kept
  // by the browser or by a proxy either; a handler may still decide otherwise.
  if (!ttl || isBlacklisted(path)) {
    if (req.headers.authorization || isPersonalPath(path)) res.setHeader('Cache-Control', 'private, no-store');
    next();
    return;
  }

  const cacheKey = generateCacheKey(req);

  // Async cache lookup — non-blocking
  cacheStore.get(cacheKey).then(cached => {
    if (cached) {
      const age = Date.now() - cached.timestamp;

      if (age < ttl) {
        const clientETag = req.headers['if-none-match'];
        if (clientETag === cached.etag) {
          res.status(304).end();
          return;
        }

        const maxAge = Math.floor((ttl - age) / 1000);
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-Age', Math.floor(age / 1000).toString());
        res.setHeader('ETag', cached.etag);
        res.setHeader('Cache-Control', cacheControlFor(req, maxAge));
        res.setHeader('Vary', 'Authorization');
        res.json(cached.data);
        return;
      }

      // Expired
      cacheStore.delete(cacheKey);
    }

    // Store original json method
    const originalJson = res.json.bind(res);

    res.json = (data: any): Response => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const etag = generateETag(data);

        cacheStore.set(cacheKey, { data, timestamp: Date.now(), etag }, ttl);

        const maxAge = Math.floor(ttl / 1000);
        res.setHeader('X-Cache', 'MISS');
        res.setHeader('ETag', etag);
        res.setHeader('Cache-Control', cacheControlFor(req, maxAge));
        res.setHeader('Vary', 'Authorization');
      }

      return originalJson(data);
    };

    next();
  }).catch(() => {
    // Cache failure should never block request
    next();
  });
};
