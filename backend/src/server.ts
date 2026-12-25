// Must stay the first import: modules below read process.env when imported.
import './config/loadEnv';
import express, { Application, Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'path';
import { existsSync } from 'fs';
import connectDB from './config/database';
import { describeMediaStorage } from './config/r2';
import ogRoutes from './routes/ogRoutes';
import {
  propertyPageOgMiddleware,
  blogArticleOgMiddleware,
  agentPageOgMiddleware,
  agencyPageOgMiddleware,
} from './controllers/ogController';
import { MAX_SOCKET_MESSAGE_BYTES, setupRealtime } from './modules/realtime';
import { setupPropertySocket } from './sockets/propertySocket';
import { setSocketInstance } from './utils/socketInstance';
import { serverLogger } from './utils/logger';

// Import and initialize Sentry for error monitoring (must be early)
import { initSentry, setupSentry, attachSentryErrorHandler } from './lib/sentry';
import { uploadErrorHandler } from './middleware/uploadErrors';
import { apiNotFound, errorHandler, safeErrorResponses } from './middleware/errorHandler';
import { trustedProxyHops } from './infrastructure/security/clientIp';

// Import security middleware
import {
  validateEnvironment,
  applyRequestSanitizers,
  applySecurityMiddleware,
  getCorsConfig,
  generalRateLimiter,
  sensitiveRateLimiter,
  paymentRateLimiter,
  xssSanitizer,
  getSocketCorsConfig,
} from './middleware/security';

// CSRF protection (double-submit cookie pattern)
import { csrfCookie, csrfValidation } from './middleware/csrf';

// Import cache middleware
import { apiCache } from './middleware/cache';

// Import Swagger configuration
import { setupSwagger } from './config/swagger';

// Load environment variables based on NODE_ENV
const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : process.env.NODE_ENV === 'staging'
    ? '.env.staging'
    : '.env.development';

dotenv.config({ path: envFile });

// Fallback to .env if environment-specific file doesn't exist
dotenv.config();

serverLogger.info(`🚀 Server starting in ${process.env.NODE_ENV || 'development'} mode`);
serverLogger.info(`🖼️  Image storage: ${describeMediaStorage()}`);
serverLogger.info(`📁 Loading environment from: ${envFile}`);

// Initialize Sentry first (before anything else)
initSentry();

// Validate environment variables (warns in dev, throws in production)
validateEnvironment();

// Initialize RSA key pair for client-side payload encryption
import { initializeKeyPair } from './utils/payloadEncryption';
initializeKeyPair();

// Import routes
import authRoutes from './routes/authRoutes';
import propertyRoutes from './routes/propertyRoutes';
import developmentRoutes from './routes/developmentRoutes';
import developmentDashboardRoutes from './routes/developmentDashboardRoutes';
import villaDestinationRoutes from './routes/villaDestinationRoutes';
import cityShowcaseRoutes from './routes/cityShowcaseRoutes';
import favoriteRoutes from './routes/favoriteRoutes';
import savedAgentRoutes from './routes/savedAgentRoutes';
import savedCityRoutes from './routes/savedCityRoutes';
import savedSearchRoutes from './routes/savedSearchRoutes';
import conversationRoutes from './routes/conversationRoutes';
import paymentRoutes from './routes/paymentRoutes';
import { payseraWebhookRouter } from './modules/billing';
import subscriptionRoutes from './routes/subscriptionRoutes';
import webhookRoutes from './routes/webhookRoutes';
import productRoutes from './routes/productRoutes';
import bankExportRoutes from './routes/bankExportRoutes';
import promotionRoutes from './routes/promotionRoutes';
import couponRoutes from './routes/couponRoutes';
import agencyRoutes from './routes/agencyRoutes';
import agencyFavoriteRoutes from './routes/agencyFavoriteRoutes';
import agencyJoinRequestRoutes from './routes/agencyJoinRequestRoutes';
import agentRoutes from './routes/agentRoutes';
import agentRequestRoutes from './routes/agentRequestRoutes';
import geocodingRoutes from './routes/geocodingRoutes';
import poiRoutes from './routes/poiRoutes';
import neighborhoodInsightsRoutes from './routes/neighborhoodInsightsRoutes';
import salesHistoryRoutes from './routes/salesHistoryRoutes';
import discountCodeRoutes from './routes/discountCodeRoutes';
import gameRewardRoutes from './routes/gameRewardRoutes';
import agencyFeaturedSubscriptionRoutes from './routes/agencyFeaturedSubscriptionRoutes';
import adminRoutes from './routes/adminRoutes';
import cityMarketDataRoutes from './routes/cityMarketDataRoutes';
import marketPageRoutes, { marketPriceRouter } from './routes/marketPageRoutes';
import licenseRoutes from './routes/licenseRoutes';
import credentialRoutes from './routes/credentialRoutes';
import sitemapRoutes from './routes/sitemapRoutes';
import viewStatsRoutes from './routes/viewStatsRoutes';
import notificationRoutes from './routes/notificationRoutes';
import propertyValuationRoutes from './routes/propertyValuationRoutes';
import { valuationV2Router, sellerRequestRouter, referralRouter } from './modules/valuation';
import inquiryRoutes from './routes/inquiryRoutes';
import viewingRoutes from './routes/viewingRoutes';
import openHouseRoutes from './routes/openHouseRoutes';
import measurementRoutes from './routes/measurementRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import siteContentRoutes from './routes/siteContentRoutes';
import achievementRoutes from './routes/achievementRoutes';
import promotionPlanRoutes from './routes/promotionPlanRoutes';
import videoRoutes from './routes/videoRoutes';
import aiRoutes from './routes/aiRoutes';
import cadastreRoutes from './routes/cadastreRoutes';
import agencyDashboardRoutes from './routes/agencyDashboardRoutes';
import fileRoutes from './routes/fileRoutes';
import routingRoutes from './routes/routingRoutes';
import terrainRoutes from './routes/terrainRoutes';
import mapProxyRoutes from './routes/mapProxyRoutes';
import newsRoutes from './routes/newsRoutes';
import articleRoutes from './routes/articleRoutes';
import testimonialRoutes from './routes/testimonialRoutes';
import pushRoutes from './routes/pushRoutes';
import businessListingRoutes from './routes/businessListingRoutes';
import listingSourceRoutes from './routes/listingSourceRoutes';
import userListingSourceRoutes from './routes/userListingSourceRoutes';
import imageProxyRoutes from './routes/imageProxyRoutes';
import adBannerRoutes from './routes/adBannerRoutes';

// Import services
import { initializeGooglePlayService } from './services/googlePlayService';
import { startCronJobs } from './cron';
import { startAutoMediaMigration } from './services/media/autoMigration';
import { initializeAppStoreService } from './services/appStoreService';
import { scheduleReconciliation } from './workers/reconciliationWorker';
import { scheduleExpirationWorker } from './workers/subscriptionExpirationWorker';
import { startPromotionRefreshWorker } from './workers/promotionRefreshWorker';
import { startMonthlyResetWorker } from './workers/monthlyResetWorker';
import { startTrialManagementJob } from './jobs/trialManagementJob';
import { startCityMarketDataUpdateJob } from './jobs/updateCityMarketData';
import { ensureAllFeaturedCitiesExist } from './services/cityMarketDataService';
import { removeDuplicateCities } from './services/cityDuplicateCleanup';
import { runScoreBackfill } from './jobs/scoreBackfillJob';
import { initializePushService } from './services/pushNotificationService';

// Create Express app
const app: Application = express();

// Trust reverse proxy (required in production behind nginx/load balancer)
app.set('trust proxy', trustedProxyHops());

// CORS must be the absolute first middleware so preflight OPTIONS requests
// always get proper headers before any other middleware can interfere
app.use(getCorsConfig());

// Setup Sentry request handlers
setupSentry(app);

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.io with secure CORS configuration
const io = new Server(httpServer, {
  cors: getSocketCorsConfig(),
  maxHttpBufferSize: MAX_SOCKET_MESSAGE_BYTES,
});

// Store Socket.IO instance for use in controllers
setSocketInstance(io);

// Sign-in, private rooms and limits for every connection
setupRealtime(io);

// Setup property socket for real-time listing updates
setupPropertySocket(io);

// Connect to database
connectDB().then(() => {
  // Seed any cities added to FEATURED_CITIES that aren't yet in the DB.
  // Safe to call every startup — skips cities that already exist.
  // Duplicates first (and the unique index that keeps them out), then seeding.
  removeDuplicateCities()
    .catch(err => serverLogger.error('Failed to remove duplicate cities:', err))
    .then(() => ensureAllFeaturedCitiesExist())
    .catch(err => serverLogger.error('Failed to seed featured cities:', err));
  // Cloudinary → R2, once, in the background (only with MEDIA_MIGRATE_ON_START=true).
  void startAutoMediaMigration();
});


// Non-blocking score backfill: updates any agent/agency records with score=0 after DB is ready.
// Runs in the background so it never delays server startup.
setTimeout(() => {
  runScoreBackfill()
    .then(r => {
      if (r.agentsUpdated > 0 || r.agenciesUpdated > 0) {
        serverLogger.info(`📊 Score backfill complete — agents: ${r.agentsUpdated}, agencies: ${r.agenciesUpdated}`);
      }
      if (r.errors.length > 0) {
        serverLogger.warn(`⚠️ Score backfill errors: ${r.errors.join('; ')}`);
      }
    })
    .catch(err => serverLogger.error('Score backfill failed:', err));
}, 5000); // 5-second delay ensures DB connection is established

// Initialize store services (if credentials are provided)
if (process.env.GOOGLE_PLAY_CLIENT_EMAIL && process.env.GOOGLE_PLAY_PRIVATE_KEY) {
  try {
    initializeGooglePlayService({
      clientEmail: process.env.GOOGLE_PLAY_CLIENT_EMAIL,
      privateKey: process.env.GOOGLE_PLAY_PRIVATE_KEY.replace(/\\n/g, '\n'),
      packageName: process.env.GOOGLE_PLAY_PACKAGE_NAME || 'com.balkanestate.app',
    });
    serverLogger.info('✅ Google Play Service initialized');
  } catch (error) {
    serverLogger.warn('⚠️  Google Play Service not initialized:', error);
  }
}

if (process.env.APP_STORE_ISSUER_ID && process.env.APP_STORE_KEY_ID && process.env.APP_STORE_PRIVATE_KEY) {
  try {
    initializeAppStoreService({
      issuerId: process.env.APP_STORE_ISSUER_ID,
      keyId: process.env.APP_STORE_KEY_ID,
      privateKey: process.env.APP_STORE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      bundleId: process.env.APP_STORE_BUNDLE_ID || 'com.balkanestate.app',
      environment: (process.env.APP_STORE_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
    });
    serverLogger.info('✅ App Store Service initialized');
  } catch (error) {
    serverLogger.warn('⚠️  App Store Service not initialized:', error);
  }
}

// Start reconciliation worker (if enabled)
if (process.env.ENABLE_RECONCILIATION === 'true') {
  scheduleReconciliation();
  serverLogger.info('✅ Reconciliation worker started');
}

// Start subscription expiration worker (always enabled for security)
scheduleExpirationWorker();
serverLogger.info('✅ Subscription expiration worker started');

// Start promotion refresh worker (for Highlight tier auto-refresh and expired promotion cleanup)
startPromotionRefreshWorker();
serverLogger.info('✅ Promotion refresh worker started');

// Start trial management job (for agent trial reminders and expirations)
startTrialManagementJob();
serverLogger.info('✅ Trial management job started');

// Start city market data update job (biweekly updates on 1st and 15th)
startCityMarketDataUpdateJob();
serverLogger.info('✅ City market data update job started (biweekly)');

// Monthly coupon refresh (1st of each month) is scheduled once, in startCronJobs() (src/cron/index.ts)

// Start monthly listing counter reset worker (1st of each month at 00:00 UTC)
startMonthlyResetWorker();
serverLogger.info('✅ Monthly listing counter reset worker started');

// Initialize push notification service (VAPID setup)
initializePushService();

// ============================================================================
// SECURITY MIDDLEWARE - Apply comprehensive security headers and CORS
// ============================================================================
applySecurityMiddleware(app);

// Body parser & cookie parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Needs the parsed body, so it comes after the parsers.
applyRequestSanitizers(app);

// Logging (in development)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Compression
app.use(compression());

// Response encryption (activates only when client sends X-Response-Key header)
import { encryptResponse } from './middleware/encryptResponse';
app.use(encryptResponse);
// After it, so an error body is cleaned before it is encrypted.
app.use(safeErrorResponses);

// Setup Swagger API documentation (development only — never in production)
// API docs expose endpoint schemas and could aid attackers
if (process.env.NODE_ENV !== 'production') {
  setupSwagger(app);
}

// Health check route (non-API, for Docker/infrastructure probes)
const healthHandler = (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    // Which build is running, so a deploy can be checked from outside.
    commit: (
      process.env.RENDER_GIT_COMMIT ||
      process.env.RAILWAY_GIT_COMMIT_SHA ||
      process.env.SOURCE_COMMIT ||
      process.env.GIT_COMMIT ||
      'unknown'
    ).slice(0, 7),
  });
};
app.get('/health', healthHandler);

// SEO routes (sitemap.xml, robots.txt) - at root level, not under /api
app.use('/', sitemapRoutes);

// ============================================================================
// API ROUTES with Rate Limiting & CSRF Protection
// ============================================================================

// Apply general rate limiting to all API routes
app.use('/api', generalRateLimiter);

// CSRF protection: set token cookie on every response, validate on mutations
// This prevents cross-origin forged requests (e.g., malicious sites tricking
// users into making API calls). Combined with JWT auth, provides defense-in-depth.
// IMPORTANT: csrfCookie must run BEFORE any /api route handlers (including
// /api/health) so that the frontend CSRF bootstrap via GET /api/health actually
// receives the Set-Cookie header.
app.use('/api', csrfCookie);
app.use('/api', csrfValidation);

// /api/health — for the frontend CSRF bootstrap (ensureCsrfToken).
// Registered AFTER csrfCookie so the response includes Set-Cookie: __csrf=...
// GET is a safe method, so csrfValidation skips it.
app.get('/api/health', healthHandler);

// Apply XSS sanitization to all API routes
app.use('/api', xssSanitizer);

// Apply API caching for GET requests (public data only)
app.use('/api', apiCache);

// OG share routes (/api/og/property/:slug).
// /api/* is always proxied nginx → Express, so social media bots are
// guaranteed to reach this endpoint even when nginx serves frontend routes
// from static files.
app.use('/api/og', ogRoutes);

// Sensitive routes with stricter rate limiting (auth, password reset, etc.)
app.use('/api/auth', sensitiveRateLimiter, authRoutes);

// Payment routes with payment-specific rate limiting
app.use('/api/payments/paysera/webhook', payseraWebhookRouter);
app.use('/api/payments', paymentRateLimiter, paymentRoutes);
app.use('/api/subscriptions', paymentRateLimiter, subscriptionRoutes);
app.use('/api/webhooks', webhookRoutes); // Webhooks from payment provider - no rate limit needed

// Standard API routes
app.use('/api/properties', propertyRoutes);
// Residences / Developments — public discovery and authored dashboard.
// Register the dashboard (authored) routes before the public slug route so
// '/api/developments/:slug' never shadows the dashboard mount.
app.use('/api/dashboard/developments', developmentDashboardRoutes);
app.use('/api/developments', developmentRoutes);
app.use('/api/villa-destinations', villaDestinationRoutes);
app.use('/api/city-showcase', cityShowcaseRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/saved-agents', savedAgentRoutes);
app.use('/api/saved-cities', savedCityRoutes); // Explore-Cities follows (drive the market digest)
app.use('/api/saved-searches', savedSearchRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/products', productRoutes);
app.use('/api/bank-exports', bankExportRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api', agencyFeaturedSubscriptionRoutes); // Register BEFORE agencyRoutes to prevent conflicts
app.use('/api/agencies', agencyRoutes);
app.use('/api/agency-dashboard', agencyDashboardRoutes);
app.use('/api/agency-favorites', agencyFavoriteRoutes);
app.use('/api/agency-join-requests', agencyJoinRequestRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/agent-requests', agentRequestRoutes);
app.use('/api/geocoding', geocodingRoutes);
app.use('/api/pois', poiRoutes); // Places of interest for the search map
// AI-powered routers apply aiRateLimiter themselves, after auth, so it counts per user
app.use('/api/neighborhood-insights', neighborhoodInsightsRoutes);
app.use('/api/ai', aiRoutes); // AI-powered endpoints (description, distances, chat, search names)
app.use('/api/sales-history', salesHistoryRoutes);
app.use('/api/discount-codes', discountCodeRoutes);
app.use('/api/game-rewards', gameRewardRoutes);
app.use('/api/cities', cityMarketDataRoutes); // City market data and recommendations
app.use('/api/market-pages', marketPageRoutes); // Country/city landing pages (property for sale / rent in …)
app.use('/api/market-prices', marketPriceRouter); // Property prices by country and city (JSON + CSV)
app.use('/api/admin', sensitiveRateLimiter, adminRoutes); // Admin panel routes (VPN + admin role required)
app.use('/api/license', licenseRoutes); // Agent license verification
app.use('/api/credentials', credentialRoutes); // Agent credentials management
app.use('/api/view-stats', viewStatsRoutes); // View statistics tracking
app.use('/api/notifications', notificationRoutes); // User notifications
// Valuation V2 (feature-flagged per market) — mounted before V1 so /v2 is never read as a V1 id.
app.use('/api/valuations/v2', valuationV2Router);
app.use('/api/seller-requests', sellerRequestRouter);
app.use('/api/referrals', referralRouter);
app.use('/api/valuations', propertyValuationRoutes); // AI-powered - rate limited in the router
app.use('/api/inquiries', inquiryRoutes); // Buyer-to-agent inquiries (rate limited)
app.use('/api/viewings', viewingRoutes); // Property viewing scheduling (rate limited)
app.use('/api/open-houses', openHouseRoutes); // Optional open houses + RSVPs
app.use('/api/measurements', measurementRoutes); // User land measurements
app.use('/api/analytics', analyticsRoutes); // Analytics and activity tracking
app.use('/api/site-content', siteContentRoutes); // Public site content (how it works videos)
app.use('/api/achievements', achievementRoutes); // User and agency achievements
app.use('/api/promotion-plans', promotionPlanRoutes); // Listing promotion and agency feature plans
app.use('/api/videos', videoRoutes); // Property video generation (FFmpeg-based)
app.use('/api/cadastre', cadastreRoutes); // Cadastre WMS proxy (GetFeatureInfo)
app.use('/api/routing', routingRoutes); // Travel routes visitor → business (OSRM proxy, IP rate limited)
app.use('/api/terrain', terrainRoutes); // Elevation grid for the map's slope tool (Terrain Tiles, IP rate limited)
app.use('/api/map', mapProxyRoutes); // Weather tile & FIRMS WMS proxy (API keys server-side)
app.use('/api/files', fileRoutes); // File access with storage access policy (ownership-based)
app.use('/api/news', newsRoutes); // Public real estate news
app.use('/api/articles', articleRoutes); // Public blog articles
app.use('/api/testimonials', testimonialRoutes); // User testimonials (submit + public list)
app.use('/api/push', pushRoutes); // Push notification subscriptions
app.use('/api/business-listings', businessListingRoutes); // Business directory listings
app.use('/api/admin/listing-sources', sensitiveRateLimiter, listingSourceRoutes); // Universal external-listing ingestion (admin only)
app.use('/api/listing-sources', sensitiveRateLimiter, userListingSourceRoutes); // Per-user external-listing feeds
app.use('/api/image-proxy', imageProxyRoutes); // Proxy external scraped images to avoid CORS
// Advertising banners (public list + impression/click tracking).
// Served under a neutral path: ad blockers match "/ad-banners" and abort the
// request, which would take out the *directly sold* banners too — first-party
// inventory the site is paid for. The old path stays mounted so anything still
// pointing at it keeps working.
app.use('/api/promo-slots', adBannerRoutes);
app.use('/api/ad-banners', adBannerRoutes);
app.use('/api', apiNotFound);

// ============================================================================
// FRONTEND SERVING + SOCIAL MEDIA OG TAG INJECTION
// ============================================================================

// FRONTEND_DIST_PATH env var can override (set by Docker build).
// Default: two levels up from backend/dist/server.js → project root dist/
const frontendDist = process.env.FRONTEND_DIST_PATH || path.join(__dirname, '..', '..', 'dist');
const frontendDistExists = existsSync(frontendDist);

if (frontendDistExists) {
  // Serve property-specific OG HTML to social media crawlers BEFORE static files.
  // Detects bot user-agents; regular browsers pass through to the SPA catch-all.
  app.get('/property/:slug', propertyPageOgMiddleware);
  app.get('/:lang/property/:slug', propertyPageOgMiddleware);
  app.get('/blog/:slug', blogArticleOgMiddleware);
  app.get('/:lang/blog/:slug', blogArticleOgMiddleware);

  // Agent / agency profiles: the og:image is their profile picture, so a
  // shared link shows the person or the agency's logo rather than the
  // generic site image. Agency slugs are "{country}/{name}", hence two routes.
  app.get('/agents/:slug', agentPageOgMiddleware);
  app.get('/:lang/agents/:slug', agentPageOgMiddleware);
  app.get('/agencies/:country/:name', agencyPageOgMiddleware);
  app.get('/agencies/:slug', agencyPageOgMiddleware);
  app.get('/:lang/agencies/:country/:name', agencyPageOgMiddleware);
  app.get('/:lang/agencies/:slug', agencyPageOgMiddleware);

  // Serve built frontend static assets (JS, CSS, images, icons, etc.)
  // Hashed assets (/assets/*) get a 1-year immutable cache; everything else
  // (including index.html) gets no-cache so browsers always re-validate.
  app.use(express.static(frontendDist, {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  }));

  // If a request looks like a static asset but wasn't served above, the file
  // doesn't exist (e.g. a stale browser cache referencing old hashed filenames
  // after a new deploy). Return 404 so the browser doesn't receive index.html
  // with Content-Type: text/html and produce a MIME-type module-script error.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (/\.(js|mjs|css|woff2?|ttf|eot|ico|png|jpe?g|gif|svg|webp|avif|map)$/i.test(req.path)) {
      res.status(404).end();
      return;
    }
    next();
  });

  // SPA catch-all: serve index.html for any non-API route so that client-side
  // routing (React Router / custom routing in App.tsx) works on direct URL access.
  // Note: path-to-regexp v8+ (used by Express 5) does not accept bare '*' —
  // use '/{*path}' (Express 5) or a regex fallback instead.
  app.use((_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  // Frontend not built yet (development mode) — normal 404 for unknown routes
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: 'Route not found' });
  });
}

// Sentry error handler (must be before other error handlers)
attachSentryErrorHandler(app);

// Upload errors (multer) -> 4xx with an actionable message, so they never fall
// through to the generic 500 handler below.
app.use(uploadErrorHandler);

app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5001;

httpServer.listen(PORT, () => {
  const isProd = process.env.NODE_ENV === 'production';
  serverLogger.info('');
  serverLogger.info('🚀 ============================================');
  serverLogger.info(`🚀 Server running on port ${PORT}`);
  serverLogger.info(`🚀 Environment: ${process.env.NODE_ENV || 'development'}`);
  serverLogger.info('🚀 ============================================');
  serverLogger.info('');
  serverLogger.info('🔒 Security Features:');
  serverLogger.info('   - Helmet security headers: Enabled');
  serverLogger.info('   - CORS: ' + (isProd ? 'Production whitelist' : 'Development (permissive)'));
  serverLogger.info('   - CSRF protection: Enabled (double-submit cookie)');
  serverLogger.info('   - Rate limiting: Enabled (general + sensitive + payment)');
  serverLogger.info('   - XSS protection: Enabled');
  serverLogger.info('   - HPP protection: Enabled');
  serverLogger.info('   - NoSQL injection protection: Enabled');
  serverLogger.info('');
  serverLogger.info('📍 Health check: http://localhost:' + PORT + '/health');
  serverLogger.info('📍 API base URL: http://localhost:' + PORT + '/api');
  serverLogger.info('📍 WebSocket URL: ws://localhost:' + PORT);
  serverLogger.info('');

  // Start subscription cron jobs
  startCronJobs();
});

export default app;
