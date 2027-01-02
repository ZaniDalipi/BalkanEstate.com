import helmet from 'helmet';
import { Request, Response, NextFunction } from 'express';
import { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';
import { buildSafeHttpsRedirect } from '../../shared/utils/redirectValidation';
import { ALLOWED_PHOTO_HOSTS } from '../../config/imageHosts';
import { isDevelopment, isProduction } from './environment';

/** Players and tours a listing may show in a frame. Keep in step with `public/_headers`. */
export const EMBED_HOSTS = [
  'www.youtube.com',
  'player.vimeo.com',
  'www.tiktok.com',
  'www.instagram.com',
  'www.facebook.com',
  'www.google.com',
  'z360-virtual-tour.vercel.app',
  'my.matterport.com',
  'kuula.co',
] as const;

/** Device features the website itself uses: voice search and "near me". Everything else is off. */
const PERMISSIONS_POLICY = 'camera=(), microphone=(self), geolocation=(self), payment=(), usb=(), serial=(), bluetooth=()';

export const permissionsPolicy = (_req: Request, res: Response, next: NextFunction): void => {
  res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
  next();
};

/**
 * Generate a per-request CSP nonce.
 * The nonce is attached to res.locals.cspNonce so it can be injected into
 * script/style tags by the HTML template (e.g., index.html).
 */
export const cspNonceMiddleware = (_req: Request, res: Response, next: NextFunction): void => {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  next();
};

/**
 * Configure Helmet security headers with per-request nonce-based CSP.
 *
 * CSP Notes:
 * - Nonce-based CSP for scripts replaces 'unsafe-inline'
 * - MapLibre GL JS v5+ no longer requires 'unsafe-eval' (no new Function() usage)
 * - Styles still use 'unsafe-inline' because Tailwind injects styles dynamically
 */
export const helmetConfig = helmet({
  // Content Security Policy
  contentSecurityPolicy: isProduction ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        // Nonce-based CSP for inline scripts (replaces 'unsafe-inline')
        (_req: IncomingMessage, res: ServerResponse) => `'nonce-${(res as any).locals?.cspNonce || ''}'`,
        'https://unpkg.com',
        'https://www.googletagmanager.com',
        'https://connect.facebook.net',
      ],
      styleSrc: [
        "'self'",
        // Styles still need 'unsafe-inline' for Tailwind CSS dynamic injection
        "'unsafe-inline'",
        'https://fonts.googleapis.com',
        'https://unpkg.com',
      ],
      fontSrc: [
        "'self'",
        'https://fonts.gstatic.com',
        'data:',
      ],
      imgSrc: [
        "'self'",
        'data:',
        'blob:',
        // Photo hosts, shared with the admin routes that accept a photo URL so
        // a saved URL can never be one this policy then blocks.
        ...ALLOWED_PHOTO_HOSTS.map(host => `https://${host}`),
        // Map tiles. Keep in step with config/mapStyles.ts — a host missing
        // here fails silently as blank tiles.
        'https://*.tile.openstreetmap.org',
        'https://tile.openstreetmap.org', // the wildcard does not cover the bare host
        'https://server.arcgisonline.com', // Esri grey canvas + satellite (keyless)
        'https://*.basemaps.cartocdn.com', // CARTO (needs VITE_CARTO_API_KEY)
        'https://tiles.stadiamaps.com', // Stadia (needs VITE_STADIA_API_KEY)
        'https://mt1.google.com', // Google raster tiles
        'https://unpkg.com',
        'https://api.mapbox.com', // MapLibre
        'https://www.googletagmanager.com', // Google Analytics fallback pixel
        'https://*.google-analytics.com',
      ],
      connectSrc: [
        "'self'",
        'https://api.balkanestateai.com',
        'https://www.balkanestateai.com',
        'wss://api.balkanestateai.com',
        'https://nominatim.openstreetmap.org',
        // Google Analytics 4 sends hits to regional hosts (region1.…) as well
        'https://www.google-analytics.com',
        'https://*.google-analytics.com',
        'https://*.analytics.google.com',
        'https://www.googletagmanager.com',
        'https://connect.facebook.net',
        'https://*.sentry.io', // Error tracking
        // Development URLs
        ...(isDevelopment ? [
          'http://localhost:5001',
          'ws://localhost:5001',
          'http://127.0.0.1:5001',
        ] : []),
      ],
      frameSrc: ["'self'", ...EMBED_HOSTS.map(host => `https://${host}`)],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'", ...ALLOWED_PHOTO_HOSTS.map(host => `https://${host}`), 'blob:'],
      workerSrc: ["'self'", 'blob:'],
      childSrc: ["'self'", 'blob:'],
      formAction: ["'self'"],
      baseUri: ["'self'"],
      upgradeInsecureRequests: isProduction ? [] : null,
    },
    // Report violations to help identify issues without breaking functionality
    reportOnly: false,
  } : false, // Disable CSP in development for easier debugging

  // Cross-Origin settings
  crossOriginEmbedderPolicy: false, // Required for external images
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },

  // DNS Prefetch Control
  dnsPrefetchControl: { allow: true },

  // Expect-CT (Certificate Transparency)
  // expectCt: isProduction ? { maxAge: 86400, enforce: true } : false,

  // Frameguard - prevent clickjacking
  frameguard: { action: 'deny' },

  // Hide X-Powered-By header
  hidePoweredBy: true,

  // HSTS - HTTP Strict Transport Security
  hsts: isProduction ? {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  } : false,

  // IE No Open
  ieNoOpen: true,

  // No Sniff - prevent MIME type sniffing
  noSniff: true,

  // Origin Agent Cluster
  originAgentCluster: true,

  // Permitted Cross Domain Policies
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },

  // Referrer Policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },

  // XSS Filter (legacy, mostly for older browsers)
  xssFilter: true,
});

/**
 * HTTPS enforcement middleware
 * In production, redirects HTTP requests to HTTPS and blocks non-secure API calls.
 * Checks X-Forwarded-Proto header (set by load balancers/reverse proxies).
 */
export const enforceHttps = (req: Request, res: Response, next: NextFunction): void => {
  if (!isProduction) {
    next();
    return;
  }

  // Allow OPTIONS preflight requests through without HTTPS check
  // so CORS headers (set by earlier middleware) are preserved in the response
  if (req.method === 'OPTIONS') {
    next();
    return;
  }

  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  if (proto !== 'https') {
    // For API requests, reject with 403 instead of redirecting
    if (req.path.startsWith('/api')) {
      res.status(403).json({ message: 'HTTPS is required' });
      return;
    }
    // For other requests, redirect to HTTPS (validated against allowlist)
    const httpsUrl = buildSafeHttpsRedirect(req);
    if (!httpsUrl) {
      res.status(400).json({ message: 'Invalid host' });
      return;
    }
    res.redirect(301, httpsUrl);
    return;
  }
  next();
};
