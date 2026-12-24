import { Request, Response } from 'express';
import sharp from 'sharp';
import { apiLogger } from '../utils/logger';
import { originalMediaUrl, originalR2PhotoUrl } from '../utils/mediaUrl';
import { cloudinaryOriginalUrl } from '../services/media/cloudinaryMigration';
import * as geminiService from '../services/geminiService';
import {
  analyseListingPhotos,
  ClaudeBudgetReachedError,
  estimateDistances,
  isClaudeConfigured,
  type LocationContext,
} from '../modules/ai';
import User from '../models/User';
import Product from '../models/Product';
import {
  FREE_TIER_LIMITS,
  PRO_TIER_LIMITS,
  ENTERPRISE_TIER_LIMITS,
  PRO_BUYER_LIMITS,
} from '../config/subscriptionConstants';
import { isPropertyType, PROPERTY_TYPES_LABEL } from '../config/propertyTypes';
import { getRoomStyle } from '../data/roomStyles';
import { getRoomStyleUsageStats } from '../utils/roomStyleLimits';
import { fetchFeedPhoto, photoOwnerFromBody } from '../services/roomStyler/feedPhotoSource';

function getNextMonthStart(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Check if the GOOGLE_AI_API_KEY is configured (AI search, search names and the
 * room styler; the listing endpoints run on Claude, see modules/ai)
 */
const isApiKeyConfigured = (): boolean => {
  return !!process.env.GOOGLE_AI_API_KEY;
};

/** 503 when this month's Claude budget is spent, otherwise 500 with `message`. */
const sendClaudeError = (res: Response, error: unknown, message: string): void => {
  if (error instanceof ClaudeBudgetReachedError) {
    res.status(503).json({ code: 'AI_BUDGET_REACHED', message: 'AI service is temporarily unavailable. Please try again later.' });
    return;
  }
  res.status(500).json({ message });
};

/**
 * POST /api/ai/generate-description
 * Generate property description and analysis from uploaded images
 * Expects multipart form data with images and JSON body fields
 */
export const generateDescription = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isClaudeConfigured()) {
      res.status(503).json({ message: 'AI service is not available. ANTHROPIC_API_KEY is not configured.' });
      return;
    }

    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      res.status(400).json({ message: 'At least one image is required.' });
      return;
    }

    // Enforce imageDescriptionLimit per plan. The photos are counted only once the analysis succeeded.
    let countPhotos = async (): Promise<void> => {};
    const userId = (req.user as any)?._id;
    if (userId) {
      const user = await User.findById(userId);
      if (user) {
        // Reset monthly counter if needed
        const now = new Date();
        if (!user.imageDescriptionUsage) {
          user.imageDescriptionUsage = { monthlyCount: 0, monthResetDate: getNextMonthStart() };
        }
        if (now >= user.imageDescriptionUsage.monthResetDate) {
          user.imageDescriptionUsage.monthlyCount = 0;
          user.imageDescriptionUsage.monthResetDate = getNextMonthStart();
        }

        // Get limit from product
        const isSubscribed = user.isSubscribed && user.hasActiveSubscription();
        if (isSubscribed && user.subscriptionPlan) {
          const product = await Product.findOne({ productId: user.subscriptionPlan });
          const rawLimit = product?.imageDescriptionLimit;
          const limit = typeof rawLimit === 'number' ? rawLimit : undefined;

          if (typeof limit === 'number' && limit !== -1) {
            const wouldExceed = user.imageDescriptionUsage.monthlyCount + files.length > limit;
            if (wouldExceed) {
              const remaining = Math.max(0, limit - user.imageDescriptionUsage.monthlyCount);
              res.status(429).json({
                message: `Auto-label limit reached. You can label ${remaining} more image${remaining === 1 ? '' : 's'} this month (limit: ${limit}/month).`,
                limit,
                used: user.imageDescriptionUsage.monthlyCount,
                remaining,
                resetDate: user.imageDescriptionUsage.monthResetDate,
              });
              return;
            }
          }

          if (typeof limit === 'number' && limit !== -1) {
            const usage = user.imageDescriptionUsage;
            countPhotos = async () => {
              usage.monthlyCount += files.length;
              await user.save();
            };
          }
        }
      }
    }

    const { language, propertyType } = req.body;

    if (!language || !propertyType) {
      res.status(400).json({ message: 'language and propertyType are required fields.' });
      return;
    }

    if (!isPropertyType(propertyType)) {
      res.status(400).json({ message: `propertyType must be one of: ${PROPERTY_TYPES_LABEL}` });
      return;
    }

    // Parse location if provided (sent as JSON string in form data)
    let location: LocationContext | undefined;
    if (req.body.location) {
      try {
        location = typeof req.body.location === 'string'
          ? JSON.parse(req.body.location)
          : req.body.location;
      } catch (_e) {
        res.status(400).json({ message: 'Invalid location JSON format.' });
        return;
      }
    }

    const photos = files.map(f => f.buffer);

    apiLogger.info(`Generating description from ${photos.length} images for ${propertyType} in ${language}`);

    const result = await analyseListingPhotos({ photos, propertyType, language, location });
    await countPhotos();

    res.json(result);
  } catch (error) {
    apiLogger.error('Error in generateDescription:', error instanceof Error ? error.message : String(error));
    sendClaudeError(res, error, 'Failed to generate property description. Please try again later.');
  }
};

/**
 * POST /api/ai/calculate-distances
 * Calculate estimated distances from a property to key amenities
 */
export const calculateDistances = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isClaudeConfigured()) {
      res.status(503).json({ message: 'AI service is not available. ANTHROPIC_API_KEY is not configured.' });
      return;
    }

    const { address, city, country, lat, lng } = req.body;

    if (!address || !city || !country || lat === undefined || lng === undefined) {
      res.status(400).json({ message: 'address, city, country, lat, and lng are all required fields.' });
      return;
    }

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      res.status(400).json({ message: 'lat and lng must be numbers.' });
      return;
    }

    apiLogger.info(`Calculating distances for ${address}, ${city}, ${country}`);

    const result = await estimateDistances({ lat, lng, address, city, country });

    res.json(result);
  } catch (error) {
    apiLogger.error('Error in calculateDistances:', error instanceof Error ? error.message : String(error));
    sendClaudeError(res, error, 'Failed to calculate distances. Please try again later.');
  }
};

/**
 * POST /api/ai/chat
 * Get AI chat response for the real estate assistant
 */
export const aiChat = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isApiKeyConfigured()) {
      res.status(503).json({ message: 'AI service is not available. GOOGLE_AI_API_KEY is not configured.' });
      return;
    }

    const { history, properties } = req.body;

    if (!history || !Array.isArray(history)) {
      res.status(400).json({ message: 'history is required and must be an array.' });
      return;
    }

    // Validate history entries have sender and text
    for (const msg of history) {
      if (!msg.sender || !msg.text) {
        res.status(400).json({ message: 'Each history entry must have sender and text fields.' });
        return;
      }
    }

    if (!properties || !Array.isArray(properties)) {
      res.status(400).json({ message: 'properties is required and must be an array.' });
      return;
    }

    // Enforce aiMessagesLimit per plan
    const userId = (req.user as any)?._id;
    if (userId) {
      const user = await User.findById(userId);
      if (user) {
        const now = new Date();
        if (!user.aiMessagesUsage) {
          user.aiMessagesUsage = { monthlyCount: 0, monthResetDate: getNextMonthStart() };
        }
        if (now >= user.aiMessagesUsage.monthResetDate) {
          user.aiMessagesUsage.monthlyCount = 0;
          user.aiMessagesUsage.monthResetDate = getNextMonthStart();
        }

        const isSubscribed = user.isSubscribed && user.hasActiveSubscription();
        let messageLimit: number = FREE_TIER_LIMITS.AI_MESSAGES; // Default for free users

        if (isSubscribed && user.subscriptionPlan) {
          const product = await Product.findOne({ productId: user.subscriptionPlan });
          const rawLimit = product?.aiMessagesLimit;
          const limit = typeof rawLimit === 'number' ? rawLimit : undefined;

          if (typeof limit === 'number') {
            messageLimit = limit;
          } else {
            // Product doesn't have aiMessagesLimit set - use plan-based defaults
            const plan = user.subscriptionPlan.toLowerCase();
            if (plan.includes('enterprise') || plan.includes('agency')) {
              messageLimit = ENTERPRISE_TIER_LIMITS.AI_MESSAGES;
            } else if (plan.includes('buyer')) {
              messageLimit = PRO_BUYER_LIMITS.AI_MESSAGES;
            } else if (plan.includes('yearly')) {
              messageLimit = PRO_TIER_LIMITS.YEARLY.AI_MESSAGES;
            } else if (plan.includes('monthly')) {
              messageLimit = PRO_TIER_LIMITS.MONTHLY.AI_MESSAGES;
            }
          }
        }

        // Enforce limit (-1 = unlimited, skip check)
        if (messageLimit !== -1) {
          if (user.aiMessagesUsage.monthlyCount >= messageLimit) {
            res.status(429).json({
              message: `AI message limit reached. You have used all ${messageLimit} messages for this month.`,
              limit: messageLimit,
              used: user.aiMessagesUsage.monthlyCount,
              remaining: 0,
              resetDate: user.aiMessagesUsage.monthResetDate,
            });
            return;
          }
          user.aiMessagesUsage.monthlyCount += 1;
          await user.save();
        }
      }
    }

    apiLogger.info(`Processing AI chat with ${history.length} messages and ${properties.length} properties`);

    const result = await geminiService.getAiChatResponse(history, properties);

    res.json(result);
  } catch (error) {
    apiLogger.error('Error in aiChat:', error instanceof Error ? error.message : String(error));
    res.status(500).json({ message: 'Failed to get AI chat response. Please try again later.' });
  }
};

/**
 * POST /api/ai/restyle-room
 * Restyle a listing's room photo into a chosen interior design style.
 * Expects JSON body { imageUrl, style, propertyId? | developmentId? | draftId? }. The image is fetched
 * server-side and sent to Gemini's image model: our own stored photos (R2 or
 * Cloudinary), or an external photo of a listing (`propertyId`), development
 * (`developmentId`) or the user's import draft (`draftId`), fetched on demand
 * and never stored.
 */
const MAX_RESTYLE_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const RESTYLE_MAX_EDGE = 1600;

/** Host of a URL for logs (never the full URL), or '?' */
const safeHost = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return '?';
  }
};

type OwnPhotoResult = { ok: true; buffer: Buffer } | { ok: false; message: string };

/** Fetch one of our own stored photos (R2 / Cloudinary original). */
const fetchOwnPhoto = async (originalUrl: string): Promise<OwnPhotoResult> => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    const upstream = await fetch(originalUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'BalkanEstate/1.0 (+https://balkanestateai.com)' },
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      apiLogger.warn(`Restyle source fetch returned ${upstream.status} for ${originalUrl}`);
      return { ok: false, message: 'Could not fetch the source image.' };
    }
    const mime = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!mime.startsWith('image/')) {
      return { ok: false, message: 'imageUrl does not point to an image.' };
    }
    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_RESTYLE_IMAGE_BYTES) {
      return { ok: false, message: 'Source image is too large (max 10 MB).' };
    }
    return { ok: true, buffer: Buffer.from(arrayBuffer) };
  } catch (fetchErr) {
    apiLogger.error('Error fetching source image for restyle:', fetchErr instanceof Error ? fetchErr.message : String(fetchErr));
    return { ok: false, message: 'Could not fetch the source image.' };
  }
};

export const restyleRoom = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isApiKeyConfigured()) {
      res.status(503).json({ message: 'AI service is not available. GOOGLE_AI_API_KEY is not configured.' });
      return;
    }

    const { imageUrl, style } = req.body;

    if (!imageUrl || typeof imageUrl !== 'string') {
      res.status(400).json({ message: 'imageUrl is required.' });
      return;
    }
    if (!style || typeof style !== 'string') {
      res.status(400).json({ message: 'style is required.' });
      return;
    }

    const styleDef = getRoomStyle(style);
    if (!styleDef) {
      res.status(400).json({ message: 'Unknown style.' });
      return;
    }

    // Our own stored photos — on R2, or listing photos still kept on
    // Cloudinary — are fetched directly. Fetch the full-size original, not the smaller size
    // the browser shows; we resize it ourselves below.
    const originalUrl = imageUrl.startsWith('https://')
      ? originalMediaUrl(imageUrl) ?? originalR2PhotoUrl(imageUrl) ?? cloudinaryOriginalUrl(imageUrl)
      : null;
    // Anything else must be an external photo of a listing, development or
    // the user's own import draft — checked below against the one named in
    // the request, or against every listing when none is named.
    const userId = (req.user as any)?._id;
    const source = originalUrl
      ? { kind: 'own' as const, url: originalUrl }
      : { kind: 'external' as const, owner: photoOwnerFromBody(req.body, userId ? String(userId) : undefined) };

    // Enforce roomStyle monthly limit. Resolve the limit from the user's REAL
    // account status (agency/pro/buyer via embedded subscription, Subscription
    // doc, proSubscription, or the isSubscribed flag) — not just `isSubscribed`,
    // so paying/agency users are never wrongly capped at the free tier.
    let resolvedLimit: number = FREE_TIER_LIMITS.ROOM_STYLES;
    if (userId) {
      const user = await User.findById(userId);
      if (user) {
        const stats = await getRoomStyleUsageStats(user);
        resolvedLimit = stats.limit;

        // Enforce only when the plan is limited (-1 = unlimited).
        if (stats.limit !== -1 && stats.remaining <= 0) {
          res.status(429).json({
            message: `Room styler limit reached. You have used all ${stats.limit} restyles for this month.`,
            limit: stats.limit,
            used: stats.used,
            remaining: 0,
            resetDate: stats.resetDate,
          });
          return;
        }
      }
    }

    // Fetch the source image server-side.
    let sourceBuffer: Buffer;
    if (source.kind === 'own') {
      const own = await fetchOwnPhoto(source.url);
      if (own.ok === false) {
        res.status(400).json({ message: own.message });
        return;
      }
      sourceBuffer = own.buffer;
    } else {
      // An imported feed listing's photo: fetched from the source site, never stored.
      const feed = await fetchFeedPhoto(imageUrl, source.owner);
      if (feed.ok === false) {
        apiLogger.warn(`Restyle refused (${feed.reason}) for ${source.owner.kind}${'id' in source.owner ? ` ${source.owner.id}` : ''} (host ${safeHost(imageUrl)})`);
        res.status(feed.status).json({ message: feed.message, reason: feed.reason });
        return;
      }
      sourceBuffer = feed.buffer;
    }

    // 1600px is plenty for the model and keeps the request small.
    let imageBase64: string;
    const sourceMime = 'image/jpeg';
    try {
      const resized = await sharp(sourceBuffer, { limitInputPixels: 50_000_000 })
        .rotate()
        .resize(RESTYLE_MAX_EDGE, RESTYLE_MAX_EDGE, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 88 })
        .toBuffer();
      imageBase64 = resized.toString('base64');
    } catch {
      res.status(400).json({ message: 'The source image could not be read.' });
      return;
    }

    apiLogger.info(`Restyling room image in "${styleDef.label}" style`);

    const result = await geminiService.restyleRoomImage(
      imageBase64,
      sourceMime,
      styleDef.id,
      styleDef.label,
      styleDef.prompt,
      styleDef.category === 'exterior' ? 'exterior' : 'interior'
    );

    // Count usage only on a successful generation, and only for limited plans.
    // Atomic $inc avoids a read-modify-write race between concurrent requests.
    if (userId && resolvedLimit !== -1) {
      await User.findByIdAndUpdate(userId, {
        $inc: { 'roomStyleUsage.monthlyCount': 1 },
      });
    }

    const imageDataUrl = `data:${result.mimeType};base64,${result.imageBase64}`;
    res.json({ imageDataUrl, style: styleDef.id });
  } catch (error) {
    if (error instanceof geminiService.RestyleError) {
      res.status(error.kind === 'no_image' ? 422 : 503).json({ message: error.message, reason: error.reason });
      return;
    }
    apiLogger.error('Error in restyleRoom:', error instanceof Error ? error.message : String(error));
    res.status(500).json({ message: 'Failed to restyle the room. Please try again later.' });
  }
};

/**
 * GET /api/ai/room-style/usage
 * Return the current user's room-styler usage + resolved monthly limit so the
 * client can render a usage meter and only show the upgrade prompt when the
 * user's REAL account status has actually run out (limit !== -1 && remaining 0).
 */
export const getRoomStyleUsage = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req.user as any)?._id;
    if (!userId) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    const stats = await getRoomStyleUsageStats(user);
    res.json({
      used: stats.used,
      limit: stats.limit,
      remaining: stats.remaining,
      resetDate: stats.resetDate,
      isPremium: stats.isPremium,
    });
  } catch (error) {
    apiLogger.error('Error in getRoomStyleUsage:', error instanceof Error ? error.message : String(error));
    res.status(500).json({ message: 'Failed to load room styler usage.' });
  }
};

/**
 * POST /api/ai/generate-search-name
 * Generate a human-readable name for a saved search based on filters
 */
export const generateSearchName = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isApiKeyConfigured()) {
      res.status(503).json({ message: 'AI service is not available. GOOGLE_AI_API_KEY is not configured.' });
      return;
    }

    const { filters, lat, lng } = req.body;

    if (!filters || typeof filters !== 'object') {
      res.status(400).json({ message: 'filters is required and must be an object.' });
      return;
    }

    // If lat/lng provided (from generateSearchNameFromCoords fallback), generate location-based name
    if (typeof lat === 'number' && typeof lng === 'number') {
      apiLogger.info(`Generating search name from coordinates: ${lat}, ${lng}`);
      const name = await geminiService.generateSearchNameFromCoords(lat, lng);
      res.json({ name });
      return;
    }

    apiLogger.info('Generating search name from filters');

    const name = await geminiService.generateSearchName(filters);

    res.json({ name });
  } catch (error) {
    apiLogger.error('Error in generateSearchName:', error instanceof Error ? error.message : String(error));
    res.status(500).json({ message: 'Failed to generate search name. Please try again later.' });
  }
};
