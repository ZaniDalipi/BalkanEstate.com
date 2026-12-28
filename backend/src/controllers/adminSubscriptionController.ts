/**
 * Admin Subscription Controller
 *
 * Handles admin operations for viewing and managing subscriptions and payments.
 * Used for monitoring payment activity and troubleshooting user subscription issues.
 */

import { agencyPlanStarted, endAgencyPlan } from '../modules/agencies';
import { AGENCY_PLAN_ID, givePlan, planChanged } from '../modules/billing';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Subscription from '../models/Subscription';
import PaymentRecord from '../models/PaymentRecord';
import SubscriptionEvent from '../models/SubscriptionEvent';
import User, { type IUser } from '../models/User';
import Agency from '../models/Agency';
import Product from '../models/Product';
import { adminLogger } from '../utils/logger';
import { invalidateCache } from '../middleware/cache';
import { getObjectIdParam } from '../utils/validateParams';
import { escapeRegex } from '../utils/escapeRegex';
import { pagingOf } from '../utils/paging';
import { answerAppError } from '../shared/http';
import { integer, objectId, optional, readFields, text } from '../shared/validation';

/**
 * @desc    Get all subscriptions with pagination and filters
 * @route   GET /api/admin/subscriptions
 * @access  Admin
 */
export const getAllSubscriptions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = pagingOf(req.query, 20);

    // Filters
    const status = req.query.status as string;
    const store = req.query.store as string;
    const search = req.query.search as string;

    // Build query
    const query: any = {};
    if (status) query.status = status;
    if (store) query.store = store;

    // If search provided, find users first then filter by user IDs
    let userIds: any[] = [];
    if (search) {
      const safeSearch = escapeRegex(String(search));
      const users = await User.find({
        $or: [
          { email: { $regex: safeSearch, $options: 'i' } },
          { name: { $regex: safeSearch, $options: 'i' } },
        ],
      }).select('_id');
      userIds = users.map(u => u._id);
      query.userId = { $in: userIds };
    }

    const [subscriptions, total] = await Promise.all([
      Subscription.find(query)
        .populate('userId', 'email name phone role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Subscription.countDocuments(query),
    ]);

    res.json({
      success: true,
      subscriptions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting subscriptions:', error);
    res.status(500).json({ message: 'Error getting subscriptions' });
  }
};

/**
 * @desc    Get subscription details by ID
 * @route   GET /api/admin/subscriptions/:id
 * @access  Admin
 */
export const getSubscriptionById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const subscription = await Subscription.findById(id)
      .populate('userId', 'email name phone role isSubscribed subscriptionStatus')
      .lean();

    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    // Get related payment records
    const payments = await PaymentRecord.find({ subscriptionId: id })
      .sort({ transactionDate: -1 })
      .lean();

    // Get subscription events
    const events = await SubscriptionEvent.find({ subscriptionId: id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({
      success: true,
      subscription,
      payments,
      events,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting subscription:', error);
    res.status(500).json({ message: 'Error getting subscription' });
  }
};

/**
 * @desc    Get all payment records with pagination and filters
 * @route   GET /api/admin/payments
 * @access  Admin
 */
export const getAllPayments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = pagingOf(req.query, 20);

    // Filters
    const status = req.query.status as string;
    const store = req.query.store as string;
    const search = req.query.search as string;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    // Build query
    const query: any = {};
    if (status) query.status = status;
    if (store) query.store = store;
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }

    // Search by email or transaction ID
    if (search) {
      const safeSearch = escapeRegex(String(search));
      query.$or = [
        { userEmail: { $regex: safeSearch, $options: 'i' } },
        { userName: { $regex: safeSearch, $options: 'i' } },
        { storeTransactionId: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [payments, total, totalAmount] = await Promise.all([
      PaymentRecord.find(query)
        .populate('userId', 'email name')
        .sort({ transactionDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PaymentRecord.countDocuments(query),
      PaymentRecord.aggregate([
        { $match: { ...query, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      success: true,
      payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      summary: {
        totalAmount: totalAmount[0]?.total || 0,
        totalTransactions: total,
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting payments:', error);
    res.status(500).json({ message: 'Error getting payments' });
  }
};

/**
 * @desc    Get payment details by ID
 * @route   GET /api/admin/payments/:id
 * @access  Admin
 */
export const getPaymentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const payment = await PaymentRecord.findById(id)
      .populate('userId', 'email name phone role')
      .populate('subscriptionId', 'plan status startDate endDate')
      .lean();

    if (!payment) {
      res.status(404).json({ message: 'Payment not found' });
      return;
    }

    res.json({
      success: true,
      payment,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting payment:', error);
    res.status(500).json({ message: 'Error getting payment' });
  }
};

/**
 * @desc    Get payment/subscription statistics
 * @route   GET /api/admin/payments/stats
 * @access  Admin
 */
export const getPaymentStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);

    const [
      totalRevenue,
      monthlyRevenue,
      lastMonthRevenue,
      activeSubscriptions,
      recentPayments,
      paymentsByStore,
      subscriptionsByStatus,
    ] = await Promise.all([
      // Total revenue all time
      PaymentRecord.aggregate([
        { $match: { status: 'completed', transactionType: 'charge' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      // This month's revenue
      PaymentRecord.aggregate([
        {
          $match: {
            status: 'completed',
            transactionType: 'charge',
            transactionDate: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      // Last month's revenue
      PaymentRecord.aggregate([
        {
          $match: {
            status: 'completed',
            transactionType: 'charge',
            transactionDate: { $gte: startOfLastMonth, $lte: endOfLastMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      // Active subscriptions count
      Subscription.countDocuments({ status: 'active' }),
      // Recent 10 payments
      PaymentRecord.find({ status: 'completed' })
        .populate('userId', 'email name')
        .sort({ transactionDate: -1 })
        .limit(10)
        .lean(),
      // Payments by store
      PaymentRecord.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$store', count: { $sum: 1 }, total: { $sum: '$amount' } } },
      ]),
      // Subscriptions by status
      Subscription.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalRevenue: totalRevenue[0]?.total || 0,
        monthlyRevenue: monthlyRevenue[0]?.total || 0,
        lastMonthRevenue: lastMonthRevenue[0]?.total || 0,
        activeSubscriptions,
        recentPayments,
        paymentsByStore: paymentsByStore.reduce((acc, curr) => {
          acc[curr._id] = { count: curr.count, total: curr.total };
          return acc;
        }, {} as Record<string, { count: number; total: number }>),
        subscriptionsByStatus: subscriptionsByStatus.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {} as Record<string, number>),
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting payment stats:', error);
    res.status(500).json({ message: 'Error getting payment stats' });
  }
};

/**
 * @desc    Manually activate a user's subscription (admin override)
 * @route   POST /api/admin/subscriptions/activate
 * @access  Admin
 */
export const activateUserSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, planName, durationDays, reason } = readFields(req.body, {
      userId: objectId(), planName: text({ min: 1, max: 100 }), durationDays: integer({ min: 1, max: 3_660 }), reason: optional(text({ max: 1_000 })),
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);
    const { user, productId } = await givePlan({
      userId, productId: planName.toLowerCase().replace(/\s+/g, '_'), expiresAt,
      adminId: String((req.user as IUser | undefined)?._id ?? ''), reason,
    });
    adminLogger.info(`[Admin] Subscription activated for user ${user._id} - Plan: ${productId}, Duration: ${durationDays} days`);

    // Invalidate caches so subscription change reflects immediately
    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: `Subscription activated for ${user.email}`,
      subscription: { planName, expiresAt, userId: user._id, email: user.email },
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    adminLogger.error('[Admin] Error activating subscription:', error);
    res.status(500).json({ message: 'Error activating subscription' });
  }
};

/**
 * @desc    Cancel a user's subscription (admin action)
 * @route   POST /api/admin/subscriptions/:id/cancel
 * @access  Admin
 */
export const cancelSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { reason, immediate } = req.body;

    const subscription = await Subscription.findById(id);
    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    const user = await User.findById(subscription.userId);

    if (immediate) {
      // Immediate cancellation
      subscription.status = 'canceled';
      subscription.canceledAt = new Date();
      subscription.expirationDate = new Date(); // Cancelled alone, it would count until its date
      subscription.cancellationReason = reason || 'Admin cancellation';

    } else {
      // Cancel at end of period
      subscription.status = 'pending_cancellation';
      subscription.autoRenewing = false;
      subscription.willCancelAt = subscription.expirationDate;
      subscription.cancellationReason = reason || 'Admin cancellation';

    }

    await subscription.save();
    // Their account, a place in an agency and hidden listings follow
    await planChanged(subscription.userId);

    // Create event
    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId: subscription.userId,
      eventType: 'subscription_canceled',
      store: subscription.store,
      metadata: {
        canceledByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason,
        immediate,
      },
    });

    adminLogger.info(`[Admin] Subscription ${id} canceled for user ${user?._id}`);

    // Invalidate caches so cancellation reflects immediately
    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: immediate ? 'Subscription canceled immediately' : 'Subscription will cancel at end of period',
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error canceling subscription:', error);
    res.status(500).json({ message: 'Error canceling subscription' });
  }
};

/**
 * @desc    Deactivate a user's subscription immediately (admin action)
 * @route   POST /api/admin/subscriptions/:id/deactivate
 * @access  Admin
 */
export const deactivateUserSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { reason } = req.body;

    if (reason && (typeof reason !== 'string' || reason.length > 500)) {
      res.status(400).json({ message: 'Reason must be a string with max 500 characters' });
      return;
    }

    const subscription = await Subscription.findById(id);
    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    if (subscription.status !== 'active' && subscription.status !== 'trial' && subscription.status !== 'grace') {
      res.status(400).json({ message: `Cannot deactivate subscription with status '${subscription.status}'` });
      return;
    }

    const previousStatus = subscription.status;
    subscription.status = 'canceled';
    subscription.canceledAt = new Date();
    subscription.expirationDate = new Date(); // Cancelled alone, it would count until its date
    subscription.autoRenewing = false;
    subscription.cancellationReason = reason || 'Admin deactivation';
    await subscription.save();

    await planChanged(subscription.userId);
    const user = await User.findById(subscription.userId);

    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId: subscription.userId,
      eventType: 'subscription_canceled',
      store: subscription.store,
      previousStatus,
      newStatus: 'canceled',
      metadata: {
        deactivatedByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason: reason || 'Admin deactivation',
      },
    });

    adminLogger.info(`[Admin] Subscription ${id} deactivated for user ${user?._id} by admin ${(req as any).user?._id}`);

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: `Subscription deactivated for ${user?.email || 'unknown user'}`,
    });
  } catch (error: unknown) {
    adminLogger.error('[Admin] Error deactivating subscription:', error);
    res.status(500).json({ message: 'Error deactivating subscription' });
  }
};

// ===== Agency Subscription Management =====

/**
 * @desc    Activate an agency's subscription (admin override)
 * @route   POST /api/admin/agencies/:agencyId/subscription/activate
 * @access  Admin
 */
export const activateAgencySubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const agencyId = getObjectIdParam(req, res, 'agencyId');
    if (!agencyId) return;

    const { durationDays, reason } = req.body;

    // Validate durationDays
    const duration = parseInt(durationDays, 10);
    if (!duration || duration < 1 || duration > 730) {
      res.status(400).json({ message: 'durationDays must be a number between 1 and 730' });
      return;
    }

    if (reason && (typeof reason !== 'string' || reason.length > 500)) {
      res.status(400).json({ message: 'Reason must be a string with max 500 characters' });
      return;
    }

    const agency = await Agency.findById(agencyId);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const previousStatus = agency.subscription?.status || 'expired';
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + duration);

    // The owner has the agency's plan on their own account; the agency and its members follow it
    if (await User.exists({ _id: agency.ownerId })) {
      await givePlan({
        userId: String(agency.ownerId), productId: AGENCY_PLAN_ID, evenIfNotSold: true, startsAt: now, expiresAt,
        adminId: String((req.user as IUser | undefined)?._id ?? ''), reason: reason || 'Admin activation',
      });
    }
    await agencyPlanStarted(agency._id, { startsAt: now, expiresAt });

    // Audit trail — use agency._id as subscriptionId since agency subscriptions are embedded
    await SubscriptionEvent.create({
      subscriptionId: agency._id,
      userId: agency.ownerId,
      eventType: 'subscription_reactivated',
      store: 'web',
      previousStatus,
      newStatus: 'active',
      metadata: {
        activatedByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason: reason || 'Admin activation',
        agencyId: String(agency._id),
        agencyName: agency.name,
        durationDays: duration,
      },
    });

    adminLogger.info(`[Admin] Agency subscription activated for ${agency.name} (${agencyId}) - Duration: ${duration} days`);

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: `Subscription activated for agency "${agency.name}"`,
      subscription: {
        status: 'active',
        startDate: now,
        expiresAt,
        agencyId: agency._id,
        agencyName: agency.name,
      },
    });
  } catch (error: unknown) {
    adminLogger.error('[Admin] Error activating agency subscription:', error);
    res.status(500).json({ message: 'Error activating agency subscription' });
  }
};

/**
 * @desc    Deactivate an agency's subscription (admin action)
 * @route   POST /api/admin/agencies/:agencyId/subscription/deactivate
 * @access  Admin
 */
export const deactivateAgencySubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const agencyId = getObjectIdParam(req, res, 'agencyId');
    if (!agencyId) return;

    const { reason, immediate } = req.body;

    if (reason && (typeof reason !== 'string' || reason.length > 500)) {
      res.status(400).json({ message: 'Reason must be a string with max 500 characters' });
      return;
    }

    const agency = await Agency.findById(agencyId);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const currentStatus = agency.subscription?.status;
    if (currentStatus !== 'active' && currentStatus !== 'trial') {
      res.status(400).json({ message: `Cannot deactivate subscription with status '${currentStatus}'` });
      return;
    }

    const shouldDeactivateNow = immediate !== false; // Default to immediate
    const previousStatus = currentStatus;

    if (shouldDeactivateNow) {
      // The owner's record ends first, or the agency would go on with it
      await Subscription.updateMany(
        { userId: { $in: [agency.ownerId, String(agency.ownerId)] }, productId: { $in: [AGENCY_PLAN_ID, 'seller_enterprise_yearly'] }, expirationDate: { $gt: new Date() } },
        { $set: { status: 'canceled', canceledAt: new Date(), expirationDate: new Date(), autoRenewing: false, cancellationReason: reason || 'Admin deactivation' } },
      );
      await endAgencyPlan(agency._id);
    } else {
      // Let it expire naturally — just disable auto-renew
      agency.subscription.autoRenew = false;
      agency.markModified('subscription');
      await agency.save();
    }

    await SubscriptionEvent.create({
      subscriptionId: agency._id,
      userId: agency.ownerId,
      eventType: 'subscription_canceled',
      store: 'web',
      previousStatus,
      newStatus: shouldDeactivateNow ? 'canceled' : previousStatus,
      metadata: {
        deactivatedByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason: reason || 'Admin deactivation',
        agencyId: String(agency._id),
        agencyName: agency.name,
        immediate: shouldDeactivateNow,
      },
    });

    adminLogger.info(`[Admin] Agency subscription ${shouldDeactivateNow ? 'deactivated' : 'set to expire'} for ${agency.name} (${agencyId})`);

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: shouldDeactivateNow
        ? `Subscription deactivated for agency "${agency.name}"`
        : `Subscription for agency "${agency.name}" will expire at end of period`,
    });
  } catch (error: unknown) {
    adminLogger.error('[Admin] Error deactivating agency subscription:', error);
    res.status(500).json({ message: 'Error deactivating agency subscription' });
  }
};

/**
 * @desc    Get agency subscription details and history
 * @route   GET /api/admin/agencies/:agencyId/subscription
 * @access  Admin
 */
export const getAgencySubscriptionHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const agencyId = getObjectIdParam(req, res, 'agencyId');
    if (!agencyId) return;

    const agency = await Agency.findById(agencyId)
      .populate('ownerId', 'name email')
      .lean();

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Fetch subscription events where metadata.agencyId matches
    const events = await SubscriptionEvent.find({
      subscriptionId: new mongoose.Types.ObjectId(agencyId),
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json({
      success: true,
      subscription: agency.subscription,
      owner: agency.ownerId,
      agencyName: agency.name,
      events,
    });
  } catch (error: unknown) {
    adminLogger.error('[Admin] Error getting agency subscription history:', error);
    res.status(500).json({ message: 'Error getting agency subscription history' });
  }
};

/**
 * @desc    Get Product configuration (for understanding tier limits)
 * @route   GET /api/admin/subscriptions/product-config/:productId
 * @access  Admin
 */
export const getProductConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;

    if (!productId) {
      res.status(400).json({ message: 'productId is required' });
      return;
    }

    const product = await Product.findOne({ productId }).lean();
    if (!product) {
      res.status(404).json({ message: `Product not found: ${productId}` });
      return;
    }

    res.json({
      success: true,
      product: {
        productId: product.productId,
        name: product.name,
        tier: product.tier,
        listingsLimit: product.listingsLimit,
        billingPeriod: product.billingPeriod,
        price: product.price,
        currency: product.currency,
        isActive: product.isActive,
        isVisible: product.isVisible,
        promotionCoupons: product.promotionCoupons,
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting product config:', error);
    res.status(500).json({ message: 'Error getting product config' });
  }
};

/**
 * @desc    List all products (for testing)
 * @route   GET /api/admin/subscriptions/products
 * @access  Admin
 */
export const getAllProducts = async (_req: Request, res: Response): Promise<void> => {
  try {
    const products = await Product.find({}).lean() as any[];

    res.json({
      success: true,
      products: products.map((p: any) => ({
        productId: p.productId,
        name: p.name,
        tier: p.tier,
        listingsLimit: p.listingsLimit,
        billingPeriod: p.billingPeriod,
        price: p.price,
        isActive: p.isActive,
        isVisible: p.isVisible,
      })),
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting products:', error);
    res.status(500).json({ message: 'Error getting products' });
  }
};

export default {
  getAllSubscriptions,
  getSubscriptionById,
  getAllPayments,
  getPaymentById,
  getPaymentStats,
  activateUserSubscription,
  cancelSubscription,
  deactivateUserSubscription,
  activateAgencySubscription,
  deactivateAgencySubscription,
  getAgencySubscriptionHistory,
  getProductConfig,
  getAllProducts,
};
