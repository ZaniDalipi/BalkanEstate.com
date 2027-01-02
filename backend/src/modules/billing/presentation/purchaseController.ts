import { Request, Response } from 'express';
import Subscription from '../infrastructure/models/Subscription';
import Product from '../infrastructure/models/Product';
import { User } from '../../users/models';
import { subscriptionLogger } from '../../../infrastructure/logging/logger';

/**
 * @desc    Activate Pro subscription for testing (Development Only)
 * @route   POST /api/subscriptions/activate-test-pro
 * @access  Private
 */
export const activateTestProSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    // Only allow in development mode
    // Named environments only: a server where NODE_ENV was forgotten must not hand out free plans.
    if (process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test') {
      res.status(403).json({ message: 'This endpoint is only available in development mode' });
      return;
    }

    const userId = (req as any).user?._id;
    const { plan = 'pro_monthly', durationMonths = 1 } = req.body;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Calculate expiration date
    const startDate = new Date();
    const expirationDate = new Date();
    expirationDate.setMonth(expirationDate.getMonth() + durationMonths);

    // Initialize/update Pro subscription (20 active listings shared)
    user.proSubscription = {
      isActive: true,
      plan: plan as 'pro_monthly' | 'pro_yearly',
      expiresAt: expirationDate,
      startedAt: startDate,
      totalListingsLimit: 20, // 20 active listings for Pro
      activeListingsCount: user.proSubscription?.activeListingsCount || 0,
      privateSellerCount: user.proSubscription?.privateSellerCount || 0,
      agentCount: user.proSubscription?.agentCount || 0,
      promotionCoupons: {
        monthly: 3,
        available: user.proSubscription?.promotionCoupons?.available || 3,
        used: user.proSubscription?.promotionCoupons?.used || 0,
        highlightCoupons: 2, // All Pro users get 2 coupons
        usedHighlightCoupons: user.proSubscription?.promotionCoupons?.usedHighlightCoupons || 0,
      },
    };

    // Update legacy fields
    user.isSubscribed = true;
    user.subscriptionPlan = 'test_pro_subscription';
    user.subscriptionProductName = `Test Pro ${plan === 'pro_monthly' ? 'Monthly' : 'Yearly'}`;
    user.subscriptionExpiresAt = expirationDate;
    user.subscriptionStartedAt = startDate;
    user.subscriptionStatus = 'active';

    await user.save();

    subscriptionLogger.info(`✅ Test Pro subscription activated for user ${user._id}`);
    subscriptionLogger.info(`   Plan: ${plan}`);
    subscriptionLogger.info(`   Expires: ${expirationDate.toISOString()}`);
    subscriptionLogger.info(`   Listings: ${user.proSubscription?.activeListingsCount || 0}/15`);
    subscriptionLogger.info(`   Highlight Coupons: ${user.proSubscription?.promotionCoupons?.highlightCoupons || 0}`);

    res.status(200).json({
      message: 'Test Pro subscription activated successfully',
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        availableRoles: user.availableRoles,
        isSubscribed: user.isSubscribed,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionExpiresAt: user.subscriptionExpiresAt,
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error activating test Pro subscription:', error);
    res.status(500).json({ message: 'Error activating test Pro subscription' });
  }
};

/**
 * @desc    Fix/sync user's proSubscription with active Subscription documents
 * @route   POST /api/subscriptions/sync-pro
 * @access  Private
 */
export const syncProSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Find any active subscription for this user
    const activeSubscription = await Subscription.findOne({
      userId,
      status: 'active',
      expirationDate: { $gt: new Date() }
    }).sort({ expirationDate: -1 });

    if (activeSubscription) {
      subscriptionLogger.info(`🔄 Syncing Pro subscription for user ${user._id}`);

      // Get product details for benefits
      const product = await Product.findOne({ productId: activeSubscription.productId });

      // Update/initialize proSubscription based on active subscription (20 listings)
      user.proSubscription = {
        isActive: true, // 🔥 THIS IS THE FIX
        plan: activeSubscription.productId.includes('yearly') ? 'pro_yearly' : 'pro_monthly',
        expiresAt: activeSubscription.expirationDate,
        startedAt: activeSubscription.startDate,
        totalListingsLimit: product?.listingsLimit || 20, // 20 active listings for Pro
        activeListingsCount: user.proSubscription?.activeListingsCount || 0,
        privateSellerCount: user.proSubscription?.privateSellerCount || 0,
        agentCount: user.proSubscription?.agentCount || 0,
        promotionCoupons: {
          monthly: product?.promotionCoupons || 3,
          available: user.proSubscription?.promotionCoupons?.available || (product?.promotionCoupons || 3),
          used: user.proSubscription?.promotionCoupons?.used || 0,
          highlightCoupons: product?.highlightedCoupons || 2, // All Pro users get 2 coupons
          usedHighlightCoupons: user.proSubscription?.promotionCoupons?.usedHighlightCoupons || 0,
        },
      };

      user.isSubscribed = true;
      user.subscriptionPlan = activeSubscription.productId;
      user.subscriptionExpiresAt = activeSubscription.expirationDate;

      await user.save();

      subscriptionLogger.info(`✅ Pro subscription synced! isActive: ${user.proSubscription?.isActive || false}`);

      res.status(200).json({
        message: 'Pro subscription synced successfully',
        user: {
          id: user._id,
          email: user.email,
          isSubscribed: user.isSubscribed,
          subscriptionPlan: user.subscriptionPlan,
          subscriptionExpiresAt: user.subscriptionExpiresAt,
        },
      });
    } else {
      res.status(404).json({
        message: 'No active subscription found',
        hint: 'Use /api/subscriptions/activate-test-pro to create a test subscription'
      });
    }
  } catch (error: any) {
    subscriptionLogger.error('Error syncing Pro subscription:', error);
    res.status(500).json({ message: 'Error syncing Pro subscription' });
  }
};
