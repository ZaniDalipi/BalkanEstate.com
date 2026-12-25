import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { Request } from 'express';
import { isDevelopment, isProduction } from './environment';

/**
 * General API rate limiter — only there to stop scrapers and runaway scripts.
 *
 * Normal use must never hit it: panning and zooming the map fires a burst of
 * requests (listings in view, clusters, counts, nearby places) on every move,
 * so a few minutes of exploring easily used up the old 1000 per 15 minutes.
 * Now 3000 per 5 minutes per visitor (~10 a second sustained), and the
 * shorter window means anyone who does hit it is back within minutes, not a
 * quarter of an hour. Login, payments, AI, uploads and messaging keep their
 * own stricter limiters.
 */
export const GENERAL_RATE_LIMIT = { windowMs: 5 * 60 * 1000, max: 3000 } as const;

export const generalRateLimiter = rateLimit({
  ...GENERAL_RATE_LIMIT,
  message: {
    error: 'Too many requests',
    message: "You're moving a little fast — please wait a moment and try again.",
    retryAfter: 5,
  },
  standardHeaders: !isProduction, // Hide rate limit config from production responses
  legacyHeaders: false,
  skip: (req: Request) => {
    // Skip rate limiting entirely in development for easier testing
    if (isDevelopment) return true;
    // Health checks skip; image-proxy has its own limiter (a results page can
    // load dozens of images and must not eat the browsing budget).
    return req.path === '/health' || req.path.startsWith('/image-proxy');
  },
  validate: { xForwardedForHeader: false },
});

/**
 * Image proxy limiter. Generous (pages load many images, and most requests
 * are cache hits) but stops one client from using us as a free resizer.
 */
export const imageProxyRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 1500,
  message: { error: 'Too many image requests. Please try again shortly.' },
  standardHeaders: !isProduction,
  legacyHeaders: false,
  skip: () => isDevelopment,
  validate: { xForwardedForHeader: false },
});

/**
 * Stricter rate limiter for login/auth endpoints only
 * Prevents brute-force and credential stuffing attacks
 * Always enforced regardless of environment
 */
export const sensitiveRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Strict for auth endpoints
  message: {
    error: 'Too many requests',
    message: 'Too many login attempts. Please try again later.',
    retryAfter: 15,
  },
  standardHeaders: !isProduction, // Hide rate limit config from production responses
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting in development
});

/**
 * Mutation rate limiter for write operations (create, update, delete, upload)
 * More generous than auth limits but still protective against abuse
 */
export const mutationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Reasonable for property management workflows
  message: {
    error: 'Too many requests',
    message: 'Too many write requests. Please slow down and try again shortly.',
    retryAfter: 15,
  },
  standardHeaders: !isProduction, // Hide rate limit config from production responses
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting in development
});

/**
 * Very strict rate limiter for payment endpoints
 * In development mode, skip rate limiting entirely to avoid blocking during testing
 */
export const paymentRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // skipped in development; 0 would refuse everything on staging
  message: {
    error: 'Too many payment attempts',
    message: 'Too many payment attempts. Please try again later.',
    retryAfter: 60,
  },
  standardHeaders: !isProduction, // Hide rate limit config from production responses
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting entirely in development
});

/**
 * Rate limiter for AI endpoints (neighborhood insights, valuations, etc.)
 * Protects against AI quota abuse while allowing reasonable usage
 * More permissive than payment but stricter than general
 *
 * Keyed per account, or per IP for anonymous callers. Apply it inside a router,
 * after `protect` / `optionalAuth`: mounted before them (in server.ts) there is
 * no req.user yet and signed-in users would be counted by IP.
 */
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour window
  max: isProduction ? 60 : 100, // 60 requests per hour in production
  message: {
    error: 'AI rate limit exceeded',
    message: 'You have made too many AI requests. Please try again later.',
    retryAfter: 60,
  },
  standardHeaders: !isProduction, // Hide rate limit config from production responses
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting in development
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.id || (req as any).user?._id;
    return userId ? `ai_user_${userId}` : ipKeyGenerator(req.ip || 'unknown');
  },
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
});

/**
 * Rate limiter for message sending and image uploads in conversations.
 * Prevents spam and resource abuse. Keyed by authenticated user ID.
 */
export const messagingRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 200, // 200 messages/hour in production
  message: {
    error: 'Too many messages',
    message: 'You are sending messages too fast. Please slow down.',
    retryAfter: 60,
  },
  standardHeaders: !isProduction,
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting in development
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.id || (req as any).user?._id;
    return userId ? `msg_user_${userId}` : ipKeyGenerator(req.ip || 'unknown');
  },
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
});

/**
 * Rate limiter for image uploads (tighter than messaging).
 * Uploads are more expensive (storage, bandwidth) so limit separately.
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // 100 uploads/hour in production
  message: {
    error: 'Too many uploads',
    message: 'You have uploaded too many images. Please try again later.',
    retryAfter: 60,
  },
  standardHeaders: !isProduction,
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip rate limiting in development
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.id || (req as any).user?._id;
    return userId ? `upload_user_${userId}` : ipKeyGenerator(req.ip || 'unknown');
  },
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
});

/**
 * Short-window anti-spam cooldown for the AI Room Styler.
 * Each generation is an expensive image-model call, so cap rapid-fire bursts
 * to a few per minute per user — on top of the monthly quota and the hourly
 * aiRateLimiter. Keyed by authenticated user ID.
 */
export const roomStyleCooldownLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 3, // max 3 generations per minute per user
  message: {
    error: 'Too many requests',
    message: "You're generating too fast. Please wait a moment and try again.",
    retryAfter: 60,
  },
  standardHeaders: !isProduction,
  legacyHeaders: false,
  skip: () => isDevelopment, // Skip in development
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.id || (req as any).user?._id;
    return userId ? `roomstyle_user_${userId}` : ipKeyGenerator(req.ip || 'unknown');
  },
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
});
