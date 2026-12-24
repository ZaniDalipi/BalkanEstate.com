import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Subscription from '../infrastructure/models/Subscription';
import PaymentRecord from '../infrastructure/models/PaymentRecord';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { User } from '../../users/models';
import { Agency } from '../../agencies/models';
import Product from '../infrastructure/models/Product';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { escapeRegex } from '../../../shared/utils/escapeRegex';

/**
 * @desc    Get all subscriptions with pagination and filters
 * @route   GET /api/admin/subscriptions
 * @access  Admin
 */
export const getAllSubscriptions = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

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
 * @desc    Get carryover stats for a user (testing)
 * @route   GET /api/admin/subscriptions/carryover/:userId
 * @access  Admin
 */
export const getCarryoverStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;

    const user = await User.findById(userId).lean();
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const product = await Product.findOne({ productId: user.subscriptionPlan }).lean();

    res.json({
      success: true,
      userId: user._id,
      email: user.email,
      name: user.name,
      subscriptionPlan: user.subscriptionPlan,
      product: product
        ? {
            productId: product.productId,
            name: product.name,
            listingsLimit: product.listingsLimit,
            billingPeriod: product.billingPeriod,
            tier: product.tier,
          }
        : null,
      monthlyListing: {
        listingsCreatedThisMonth: user.subscription?.listingsCreatedThisMonth ?? 0,
        monthResetDate: user.subscription?.monthResetDate ?? null,
      },
      activeListingsCount: user.subscription?.activeListingsCount ?? 0,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting carryover stats:', error);
    res.status(500).json({ message: 'Error getting carryover stats' });
  }
};
