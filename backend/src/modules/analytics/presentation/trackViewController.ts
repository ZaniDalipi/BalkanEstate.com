import { Request, Response } from 'express';
import { clientIpOf } from '../../../infrastructure/security/clientIp';
import crypto from 'crypto';
import PageView, { EntityType } from '../infrastructure/models/PageView';
import { Property } from '../../properties/models';
import { Agent, Agency } from '../../agencies/models';
import { IUser } from '../../users/models';
import { incrementViewCount } from '../../users';
import { checkViewMilestone } from '../../notifications';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { isValidObjectId, getObjectIdParam } from '../../../shared/utils/validateParams';
import { resolveId } from '../../../shared/utils/idObfuscation';

/**
 * Helper function to hash IP address for privacy
 */
const hashIP = (ip: string): string => {
  return crypto.createHash('sha256').update(ip).digest('hex').substring(0, 16);
};

/**
 * Helper function to detect device type from user agent
 */
const detectDeviceType = (userAgent: string): 'desktop' | 'mobile' | 'tablet' => {
  const ua = userAgent.toLowerCase();
  if (/tablet|ipad|playbook|silk/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
};

/**
 * Helper function to detect referrer type
 */
const detectReferrerType = (referrer: string): 'direct' | 'search' | 'social' | 'email' | 'other' => {
  if (!referrer) return 'direct';

  const lowerReferrer = referrer.toLowerCase();

  if (/google|bing|yahoo|duckduckgo|baidu|yandex/i.test(lowerReferrer)) {
    return 'search';
  }

  if (/facebook|twitter|instagram|linkedin|pinterest|tiktok|reddit/i.test(lowerReferrer)) {
    return 'social';
  }

  if (/mail|outlook|gmail|yahoo.*mail/i.test(lowerReferrer)) {
    return 'email';
  }

  return 'other';
};

/**
 * Check if a view is unique (not viewed in last 24 hours by same visitor)
 */
const isUniqueView = async (
  entityType: EntityType,
  entityId: string,
  viewerId?: string,
  ipHash?: string,
  sessionId?: string
): Promise<boolean> => {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const query: any = {
    entityType,
    entityId,
    createdAt: { $gte: twentyFourHoursAgo },
  };

  if (viewerId) {
    query.viewerId = viewerId;
    const existingView = await PageView.findOne(query);
    if (existingView) return false;
  }

  if (ipHash) {
    delete query.viewerId;
    query.ipHash = ipHash;
    const existingView = await PageView.findOne(query);
    if (existingView) return false;
  }

  if (sessionId) {
    delete query.ipHash;
    query.sessionId = sessionId;
    const existingView = await PageView.findOne(query);
    if (existingView) return false;
  }

  return true;
};

const MAX_VIEW_SECONDS = 24 * 60 * 60;

/** Anybody may report a view, so what they report is bounded before it is stored. */
const secondsOnPage = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.min(value, MAX_VIEW_SECONDS) : 0;

const shortText = (value: unknown, max: number): string | undefined =>
  typeof value === 'string' && value ? value.slice(0, max) : undefined;

// @desc    Record a page view
// @route   POST /api/view-stats/track
// @access  Public
export const trackView = async (req: Request, res: Response): Promise<void> => {
  try {
    const { entityType, entityId } = req.body ?? {};
    const sessionId = shortText(req.body?.sessionId, 100);
    const referrer = shortText(req.body?.referrer, 1_000);

    if (!entityType || !entityId) {
      res.status(400).json({ message: 'entityType and entityId are required' });
      return;
    }

    if (!['property', 'agent', 'agency'].includes(entityType)) {
      res.status(400).json({ message: 'Invalid entityType' });
      return;
    }

    const resolvedEntityId = typeof entityId === 'string' ? resolveId(entityId) : null;
    if (!resolvedEntityId || !isValidObjectId(resolvedEntityId)) {
      res.status(400).json({ message: 'Invalid entityId format' });
      return;
    }

    const viewerId = req.user ? String((req.user as IUser)._id) : undefined;
    const ip = clientIpOf(req);
    const ipHash = hashIP(ip);
    const userAgent = req.headers['user-agent'] || '';
    const deviceType = detectDeviceType(userAgent);
    const referrerType = detectReferrerType(referrer ?? '');

    const isUnique = await isUniqueView(entityType, resolvedEntityId, viewerId, ipHash, sessionId);

    const pageView = await PageView.create({
      entityType,
      entityId: resolvedEntityId,
      viewerId,
      sessionId,
      ipHash,
      userAgent: userAgent.slice(0, 300),
      deviceType,
      referrer,
      referrerType,
      duration: secondsOnPage(req.body?.duration),
      isUnique,
    });

    // Use atomic update to avoid full document validation issues
    // This prevents errors when documents have missing optional fields
    const updateData: Record<string, any> = {
      $inc: {
        views: 1,
        'viewStats.totalViews': 1,
        ...(isUnique ? { 'viewStats.uniqueViews': 1 } : {}),
      },
      $set: {
        'viewStats.lastViewedAt': new Date(),
      },
    };

    let updatedEntity: any;
    if (entityType === 'property') {
      updatedEntity = await Property.findByIdAndUpdate(
        resolvedEntityId,
        updateData,
        { new: true, runValidators: false }
      );
    } else if (entityType === 'agent') {
      updatedEntity = await Agent.findByIdAndUpdate(
        resolvedEntityId,
        updateData,
        { new: true, runValidators: false }
      );
    } else {
      updatedEntity = await Agency.findByIdAndUpdate(
        resolvedEntityId,
        updateData,
        { new: true, runValidators: false }
      );
    }

    if (updatedEntity && entityType === 'property' && updatedEntity.sellerId) {
      await incrementViewCount(String(updatedEntity.sellerId));

      // Check for view milestones and send engagement notifications
      // This runs async in the background to not block the response
      checkViewMilestone(
        resolvedEntityId,
        updatedEntity.views || 0,
        updatedEntity.isPromoted || false
      ).catch((err) => apiLogger.error('Milestone check error:', err));
    }

    res.status(201).json({
      success: true,
      isUnique,
      viewId: pageView._id,
    });
  } catch (error: any) {
    apiLogger.error('Track view error:', error);
    res.status(500).json({ message: 'Error tracking view' });
  }
};

// @desc    Update view duration (called when user leaves page)
// @route   PATCH /api/view-stats/:viewId/duration
// @access  Public
export const updateViewDuration = async (req: Request, res: Response): Promise<void> => {
  try {
    const viewId = getObjectIdParam(req, res, 'viewId');
    if (!viewId) return;
    const duration = secondsOnPage(req.body?.duration);

    if (duration === 0) {
      res.status(400).json({ message: 'Valid duration is required' });
      return;
    }

    await PageView.findByIdAndUpdate(viewId, { duration });
    res.json({ success: true });
  } catch (error: any) {
    apiLogger.error('Update view duration error:', error);
    res.status(500).json({ message: 'Error updating duration' });
  }
};
