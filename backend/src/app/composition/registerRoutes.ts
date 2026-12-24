import type { Application } from 'express';
import { aiRateLimiter, paymentRateLimiter, sensitiveRateLimiter } from '../../middleware/security';
import ogRoutes from '../../routes/ogRoutes';
import authRoutes from '../../routes/authRoutes';
import propertyRoutes from '../../routes/propertyRoutes';
import developmentRoutes from '../../routes/developmentRoutes';
import developmentDashboardRoutes from '../../routes/developmentDashboardRoutes';
import villaDestinationRoutes from '../../routes/villaDestinationRoutes';
import cityShowcaseRoutes from '../../routes/cityShowcaseRoutes';
import favoriteRoutes from '../../routes/favoriteRoutes';
import savedAgentRoutes from '../../routes/savedAgentRoutes';
import savedCityRoutes from '../../routes/savedCityRoutes';
import savedSearchRoutes from '../../routes/savedSearchRoutes';
import conversationRoutes from '../../routes/conversationRoutes';
import paymentRoutes from '../../routes/paymentRoutes';
import subscriptionRoutes from '../../routes/subscriptionRoutes';
import webhookRoutes from '../../routes/webhookRoutes';
import productRoutes from '../../routes/productRoutes';
import bankExportRoutes from '../../routes/bankExportRoutes';
import promotionRoutes from '../../routes/promotionRoutes';
import couponRoutes from '../../routes/couponRoutes';
import agencyRoutes from '../../routes/agencyRoutes';
import agencyFavoriteRoutes from '../../routes/agencyFavoriteRoutes';
import agencyJoinRequestRoutes from '../../routes/agencyJoinRequestRoutes';
import agentRoutes from '../../routes/agentRoutes';
import agentRequestRoutes from '../../routes/agentRequestRoutes';
import geocodingRoutes from '../../routes/geocodingRoutes';
import poiRoutes from '../../routes/poiRoutes';
import neighborhoodInsightsRoutes from '../../routes/neighborhoodInsightsRoutes';
import salesHistoryRoutes from '../../routes/salesHistoryRoutes';
import discountCodeRoutes from '../../routes/discountCodeRoutes';
import gameRewardRoutes from '../../routes/gameRewardRoutes';
import agencyFeaturedSubscriptionRoutes from '../../routes/agencyFeaturedSubscriptionRoutes';
import adminRoutes from '../../routes/adminRoutes';
import cityMarketDataRoutes from '../../routes/cityMarketDataRoutes';
import marketPageRoutes, { marketPriceRouter } from '../../routes/marketPageRoutes';
import licenseRoutes from '../../routes/licenseRoutes';
import credentialRoutes from '../../routes/credentialRoutes';
import sitemapRoutes from '../../routes/sitemapRoutes';
import viewStatsRoutes from '../../routes/viewStatsRoutes';
import notificationRoutes from '../../routes/notificationRoutes';
import propertyValuationRoutes from '../../routes/propertyValuationRoutes';
import { valuationV2Router, sellerRequestRouter, referralRouter } from '../../modules/valuation';
import inquiryRoutes from '../../routes/inquiryRoutes';
import viewingRoutes from '../../routes/viewingRoutes';
import openHouseRoutes from '../../routes/openHouseRoutes';
import measurementRoutes from '../../routes/measurementRoutes';
import analyticsRoutes from '../../routes/analyticsRoutes';
import siteContentRoutes from '../../routes/siteContentRoutes';
import achievementRoutes from '../../routes/achievementRoutes';
import promotionPlanRoutes from '../../routes/promotionPlanRoutes';
import videoRoutes from '../../routes/videoRoutes';
import aiRoutes from '../../routes/aiRoutes';
import cadastreRoutes from '../../routes/cadastreRoutes';
import agencyDashboardRoutes from '../../routes/agencyDashboardRoutes';
import fileRoutes from '../../routes/fileRoutes';
import routingRoutes from '../../routes/routingRoutes';
import terrainRoutes from '../../routes/terrainRoutes';
import mapProxyRoutes from '../../routes/mapProxyRoutes';
import { articleRouter, newsRouter } from '../../modules/content';
import testimonialRoutes from '../../routes/testimonialRoutes';
import pushRoutes from '../../routes/pushRoutes';
import businessListingRoutes from '../../routes/businessListingRoutes';
import listingSourceRoutes from '../../routes/listingSourceRoutes';
import userListingSourceRoutes from '../../routes/userListingSourceRoutes';
import imageProxyRoutes from '../../routes/imageProxyRoutes';
import adBannerRoutes from '../../routes/adBannerRoutes';
import { healthHandler } from './health';

/** Routes at the site root: probes and SEO files. */
export const registerRootRoutes = (app: Application): void => {
  // Health check route (non-API, for Docker/infrastructure probes)
  app.get('/health', healthHandler);

  // SEO routes (sitemap.xml, robots.txt) - at root level, not under /api
  app.use('/', sitemapRoutes);
};

/** Every /api route. The order is part of the contract: see the notes at the mounts. */
export const registerApiRoutes = (app: Application): void => {
  // OG share routes (/api/og/property/:slug).
  // /api/* is always proxied nginx → Express, so social media bots are
  // guaranteed to reach this endpoint even when nginx serves frontend routes
  // from static files.
  app.use('/api/og', ogRoutes);

  // Sensitive routes with stricter rate limiting (auth, password reset, etc.)
  app.use('/api/auth', sensitiveRateLimiter, authRoutes);

  // Payment routes with payment-specific rate limiting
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
  app.use('/api/neighborhood-insights', aiRateLimiter, neighborhoodInsightsRoutes); // AI-powered - rate limited
  app.use('/api/ai', aiRateLimiter, aiRoutes); // AI-powered endpoints (description, distances, chat, search names)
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
  app.use('/api/valuations', aiRateLimiter, propertyValuationRoutes); // AI-powered - rate limited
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
  app.use('/api/news', newsRouter); // Public real estate news (modules/content)
  app.use('/api/articles', articleRouter); // Public blog articles (modules/content)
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
};
