import { Request, Response } from 'express';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import PaymentRecord from '../infrastructure/models/PaymentRecord';
import Product from '../infrastructure/models/Product';
import { User } from '../../users/models';
import { getGooglePlayService } from '../infrastructure/googlePlayService';
import { getAppStoreService } from '../infrastructure/appStoreService';
import { subscriptionLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

/**
 * @desc    Create a new subscription (web purchases)
 * @route   POST /api/subscriptions
 * @access  Private
 */
export const createSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const { productId, store, purchaseToken, transactionId } = req.body;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    // Find the product
    const product = await Product.findOne({ productId });
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    // Validate purchase based on store
    if (store === 'google' && purchaseToken) {
      const googlePlayService = getGooglePlayService();
      await googlePlayService.validateSubscription(
        product.googlePlayProductId!,
        purchaseToken
      );
    } else if (store === 'apple' && transactionId) {
      const appStoreService = getAppStoreService();
      await appStoreService.validateTransaction(transactionId);
    } else if (store === 'web') {
      // Web purchases are activated by the payment provider's confirmation
      // (or a 100% coupon), never by the client asking for it.
      res.status(400).json({
        message: 'Web subscriptions are activated after payment confirmation',
        code: 'WEB_PURCHASE_NOT_ALLOWED',
      });
      return;
    } else {
      res.status(400).json({ message: 'Invalid store or missing purchase information' });
      return;
    }

    // Calculate dates
    const startDate = new Date();
    const expirationDate = new Date();

    if (product.billingPeriod === 'monthly') {
      expirationDate.setMonth(expirationDate.getMonth() + 1);
    } else if (product.billingPeriod === 'yearly') {
      expirationDate.setFullYear(expirationDate.getFullYear() + 1);
    }

    // Create subscription
    const subscription = await Subscription.create({
      userId,
      store,
      productId: product.productId,
      googlePlayProductId: product.googlePlayProductId,
      appStoreProductId: product.appStoreProductId,
      externalProductId: product.externalProductId,
      purchaseToken: store === 'google' ? purchaseToken : undefined,
      transactionId: store === 'apple' ? transactionId : undefined,
      startDate,
      expirationDate,
      renewalDate: expirationDate,
      status: 'active',
      autoRenewing: true,
      price: product.price,
      currency: product.currency,
    });

    // Create subscription event
    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId,
      eventType: 'subscription_purchased',
      store,
      metadata: { productId, price: product.price },
    });

    // Create payment record
    await PaymentRecord.create({
      userId,
      subscriptionId: subscription._id,
      store,
      storeTransactionId: transactionId || purchaseToken || `web_${Date.now()}`,
      transactionType: 'charge',
      transactionDate: startDate,
      amount: product.price,
      currency: product.currency,
      status: 'completed',
      productId: product.productId,
    });

    // Update user subscription status and initialize proSubscription
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.isSubscribed = true;
    user.subscriptionPlan = product.productId;
    user.subscriptionExpiresAt = expirationDate;

    // Initialize unified Pro subscription (20 active listings shared)
    user.proSubscription = {
      isActive: true,
      plan: product.billingPeriod === 'monthly' ? 'pro_monthly' : 'pro_yearly',
      expiresAt: expirationDate,
      startedAt: startDate,
      totalListingsLimit: product.listingsLimit || 20, // 20 active listings for Pro
      activeListingsCount: 0,
      privateSellerCount: 0,
      agentCount: 0,
      promotionCoupons: {
        monthly: product.promotionCoupons || 3,
        available: product.promotionCoupons || 3,
        used: 0,
        highlightCoupons: product.highlightedCoupons || 2, // All Pro users get 2 coupons
        usedHighlightCoupons: 0,
      },
    };

    // Initialize modern unified subscription system
    const monthStart = new Date(startDate);
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    // Map product tier to subscription tier
    let subscriptionTier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer' = 'pro';
    if (product.tier === 'agency') {
      subscriptionTier = user.agency?.role === 'owner' ? 'agency_owner' : 'agency_agent';
    } else if (product.tier === 'buyer') {
      subscriptionTier = 'buyer';
    } else if (product.tier === 'free') {
      subscriptionTier = 'free';
    }

    user.subscription = {
      tier: subscriptionTier,
      status: 'active',
      startDate,
      expiresAt: expirationDate,
      listingsLimit: product.listingsLimit || 20,
      activeListingsCount: 0,
      privateSellerCount: 0,
      agentCount: 0,
      listingsCreatedThisMonth: 0,
      monthResetDate: monthStart,
      promotionCoupons: product.promotionCoupons ? {
        monthly: product.promotionCoupons,
        available: product.promotionCoupons,
        used: 0,
        rollover: 0,
        lastRefresh: monthStart,
      } : undefined,
      savedSearchesLimit: product.savedSearchesLimit,
      totalPaid: product.price,
    };

    await user.save();

    res.status(201).json({
      message: 'Subscription created successfully',
      subscription: {
        id: subscription._id,
        productId: subscription.productId,
        status: subscription.status,
        startDate: subscription.startDate,
        expirationDate: subscription.expirationDate,
      },
      user: {
        id: user._id,
        email: user.email,
        isSubscribed: user.isSubscribed,
        subscriptionPlan: user.subscriptionPlan,
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error creating subscription:', error);
    res.status(500).json({ message: 'Error creating subscription' });
  }
};

/**
 * @desc    Verify and sync subscription status with store
 * @route   POST /api/subscriptions/:id/verify
 * @access  Private
 */
export const verifySubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const subscription = await Subscription.findOne({ _id: id, userId });

    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    let storeData: any = null;

    // Verify with the appropriate store
    if (subscription.store === 'google' && subscription.purchaseToken) {
      const googlePlayService = getGooglePlayService();
      storeData = await googlePlayService.validateSubscription(
        subscription.googlePlayProductId!,
        subscription.purchaseToken
      );

      // Update subscription based on store data
      const expiryDate = new Date(parseInt(storeData.expiryTimeMillis));
      subscription.expirationDate = expiryDate;
      subscription.autoRenewing = storeData.autoRenewing;

      if (storeData.purchaseState === 0 && expiryDate > new Date()) {
        subscription.status = 'active';
      } else {
        subscription.status = 'expired';
      }
    } else if (subscription.store === 'apple' && subscription.transactionId) {
      const appStoreService = getAppStoreService();
      storeData = await appStoreService.getSubscriptionStatus(subscription.transactionId);

      // Parse and update based on App Store response
      // (Implementation depends on response structure)
    }

    await subscription.save();

    res.status(200).json({
      message: 'Subscription verified and synced',
      subscription: {
        id: subscription._id,
        status: subscription.status,
        expirationDate: subscription.expirationDate,
        autoRenewing: subscription.autoRenewing,
        isActive: subscription.isActive(),
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error verifying subscription:', error);
    res.status(500).json({ message: 'Error verifying subscription' });
  }
};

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
