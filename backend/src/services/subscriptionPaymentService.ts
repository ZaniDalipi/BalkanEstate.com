import mongoose from 'mongoose';
import User from '../models/User';
import Subscription from '../models/Subscription';
import PaymentRecord from '../models/PaymentRecord';
import SubscriptionEvent from '../models/SubscriptionEvent';
import Product from '../models/Product';
import Agency from '../models/Agency';
import PromotionCoupon from '../models/PromotionCoupon';
import { sendAgentRegistrationCouponsEmail, sendEnterpriseWelcomeEmail, sendSubscriptionInvoice, sendProSubscriptionWelcomeEmail, sendMonthlyCouponEmail, sendSubscriptionExpired, sendSubscriptionExpiringSoon, sendRenewalReminderEmail } from './emailService';
import { createNotificationWithPush } from './engagementService';
import { generateSecureRandomString } from '../utils/secureRandom';
import { paymentLogger } from '../utils/logger';
import { clearUserPlan } from '../modules/billing/infrastructure/userPlan';
import { periodEnd, renewalStart } from '../modules/billing/domain/plan';
import { FREE_TIER_LIMITS, PRO_TIER_LIMITS, ENTERPRISE_TIER_LIMITS } from '../config/subscriptionConstants';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Secure Subscription Payment Service
 * Handles atomic operations for payment -> subscription -> user updates
 * Ensures data consistency and prevents partial updates
 */

interface ProcessPaymentParams {
  userId: mongoose.Types.ObjectId | string;
  productId: string;
  store: 'google' | 'apple' | 'web';
  amount: number;
  currency: string;
  purchaseToken?: string;
  transactionId?: string;
  startDate?: Date;
  discountCode?: string;
  originalAmount?: number;
  /** The person ordered and paid this themselves: it always counts, also after a cancellation. */
  paidByUser?: boolean;
  /** For purchases in a mobile app: what stays the same for all renewals, and the end the store gives. */
  storeKey?: string;
  periodEndsAt?: Date;
}

interface ProcessPaymentResult {
  success: boolean;
  subscription?: any;
  paymentRecord?: any;
  user?: any;
  message: string;
  paymentId?: string;
  subscriptionId?: string;
  skipped?: boolean;
}

/**
 * Process a subscription payment with full atomicity
 * This ensures that if any step fails, all changes are rolled back
 */
export async function processSubscriptionPayment(
  params: ProcessPaymentParams
): Promise<ProcessPaymentResult> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      userId,
      productId,
      store,
      amount,
      currency,
      purchaseToken,
      transactionId,
      startDate = new Date(),
    } = params;

    // 1. Find the product
    const product = await Product.findOne({ productId }).session(session);
    if (!product) {
      throw new Error(`Product not found: ${productId}`);
    }

    // 2. Find the user
    const user = await User.findById(userId).session(session);
    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    // The same payment again (a repeated message): nothing more is given for it.
    if (transactionId) {
      const known = await PaymentRecord.findOne({ store, storeTransactionId: transactionId }).session(session);
      if (known) {
        const paidFor = await Subscription.findById(known.subscriptionId).session(session);
        await session.abortTransaction();
        return { success: true, skipped: true, subscription: paidFor, paymentRecord: known, message: 'Payment was already processed' };
      }
    }

    // 4. Create or update subscription
    if (!isProduction) paymentLogger.info('🔍 Checking for existing subscription...');
    const existingSubscription = await Subscription.findOne({
      userId,
      productId,
      // An automatic renewal doesn't revive a cancelled plan; a person who pays again continues it.
      ...(params.paidByUser
        ? { $or: [{ status: { $in: ['active', 'grace'] } }, { status: { $in: ['pending_cancellation', 'canceled'] }, expirationDate: { $gt: new Date() } }] }
        : { status: { $in: ['active', 'grace'] } }),
    }).sort({ expirationDate: -1 }).session(session);

    // 3. The paid period starts when the time already paid for ends
    const expirationDate = params.periodEndsAt
      ? new Date(Math.max(params.periodEndsAt.getTime(), existingSubscription?.expirationDate.getTime() ?? 0))
      : periodEnd(renewalStart(startDate, existingSubscription?.expirationDate), product.billingPeriod);
    // eslint-disable-next-line prefer-const
    let subscription!: NonNullable<typeof existingSubscription>;

    // Cancel any active subscriptions for DIFFERENT products (plan upgrade/switch)
    if (!existingSubscription) {
      const otherActiveSubscriptions = await Subscription.find({
        userId,
        productId: { $ne: productId },
        status: { $in: ['active', 'grace', 'pending_cancellation'] },
      }).session(session);

      for (const oldSub of otherActiveSubscriptions) {
        if (!isProduction) paymentLogger.info('🔄 Canceling old subscription for plan switch:', oldSub.productId, '→', productId);
        oldSub.status = 'canceled' as any;
        oldSub.canceledAt = new Date();
        oldSub.autoRenewing = false;
        oldSub.lastUpdated = new Date();
        await oldSub.save({ session });

        // Log the upgrade event
        await SubscriptionEvent.create(
          [{
            subscriptionId: oldSub._id,
            userId,
            eventType: 'subscription_canceled',
            store,
            hasFinancialImpact: false,
            amount: 0,
            currency,
            productId: oldSub.productId,
            metadata: {
              reason: 'plan_upgrade',
              newProductId: productId,
            },
          }],
          { session }
        );
      }
    }

    if (existingSubscription) {
      // CRITICAL: Respect admin actions - only renew if autoRenewing is true
      // If admin has disabled auto-renewal, this payment should not renew the subscription
      if (!existingSubscription.autoRenewing && !params.paidByUser) {
        paymentLogger.warn('⚠️ Auto-renewal disabled for subscription:', {
          subscriptionId: existingSubscription._id,
          userId,
          productId,
          reason: 'Admin deactivation or user cancellation',
        });
        // Create a payment record but mark subscription as not renewed
        // This allows the payment to be tracked but prevents auto-renewal
        const [paymentRecord] = await PaymentRecord.create(
          [{
            userId,
            store,
            amount,
            currency,
            productId,
            subscriptionId: existingSubscription._id,
            status: 'completed',
            storeTransactionId: transactionId || purchaseToken || `web_payment_${userId}_${Date.now()}_${generateSecureRandomString(8).toLowerCase()}`,
            transactionType: 'charge',
            transactionDate: new Date(),
            metadata: {
              autoRenewalDisabled: true,
              subscriptionId: existingSubscription._id,
              reason: 'Auto-renewal was disabled by admin action',
            },
          }],
          { session }
        );
        await session.commitTransaction();
        session.endSession();
        return {
          success: false,
          message: 'Auto-renewal is disabled for this subscription',
          paymentId: String(paymentRecord._id),
          subscriptionId: String(existingSubscription._id),
          skipped: true,
        };
      }

      if (!isProduction) paymentLogger.info('🔄 Renewing existing subscription:', existingSubscription._id);
      // Renew existing subscription
      existingSubscription.expirationDate = expirationDate;
      existingSubscription.renewalDate = expirationDate;
      existingSubscription.status = 'active';
      existingSubscription.autoRenewing = true; // Maintain auto-renewal for next cycle
      existingSubscription.price = amount;
      existingSubscription.canceledAt = undefined;
      existingSubscription.cancellationReason = undefined;
      existingSubscription.willCancelAt = undefined;
      existingSubscription.gracePeriodEndDate = undefined;
      existingSubscription.lastUpdated = new Date();
      if (params.storeKey) {
        existingSubscription.store = store;
        existingSubscription.googlePlayProductId = product.googlePlayProductId;
        existingSubscription.appStoreProductId = product.appStoreProductId;
        existingSubscription.purchaseToken = store === 'google' ? params.storeKey : undefined;
        existingSubscription.transactionId = store === 'apple' ? params.storeKey : undefined;
      }
      await existingSubscription.save({ session });
      subscription = existingSubscription;
      if (!isProduction) paymentLogger.info('✅ Subscription renewed successfully');
    } else {
      if (!isProduction) paymentLogger.info('➕ Creating new subscription...');

      // Generate unique tokens for web subscriptions if not provided (using secure random)
      // This prevents duplicate key errors when multiple users create free subscriptions
      const webPurchaseToken = store === 'web' && !purchaseToken
        ? `web_${userId}_${Date.now()}_${generateSecureRandomString(8).toLowerCase()}`
        : purchaseToken;

      const webTransactionId = store === 'web' && !transactionId
        ? `web_txn_${userId}_${Date.now()}_${generateSecureRandomString(8).toLowerCase()}`
        : transactionId;

      // Create new subscription
      const subscriptionData: any = {
        userId,
        store,
        productId,
        googlePlayProductId: product.googlePlayProductId,
        appStoreProductId: product.appStoreProductId,
        externalProductId: product.externalProductId,
        startDate,
        expirationDate,
        renewalDate: expirationDate,
        status: 'active',
        autoRenewing: true,
        price: amount,
        currency,
      };

      // Only include purchaseToken/transactionId if they exist
      // This prevents setting null values that would violate unique constraints
      if (webPurchaseToken) {
        subscriptionData.purchaseToken = webPurchaseToken;
      }
      if (webTransactionId) {
        subscriptionData.transactionId = store === 'apple' && params.storeKey ? params.storeKey : webTransactionId;
      }

      const [newSubscription] = await Subscription.create(
        [subscriptionData],
        { session }
      );
      subscription = newSubscription;
      if (!isProduction) paymentLogger.info('✅ New subscription created:', subscription._id);
    }

    // 5. Create payment record
    if (!isProduction) paymentLogger.info('💳 Creating payment record...');

    // This payment's own id: a renewal is a payment of its own
    const paymentTransactionId = transactionId
      || (existingSubscription ? undefined : subscription.transactionId)
      || (existingSubscription ? undefined : subscription.purchaseToken)
      || `web_payment_${userId}_${Date.now()}_${generateSecureRandomString(8).toLowerCase()}`;

    const [paymentRecord] = await PaymentRecord.create(
      [
        {
          userId,
          userEmail: user.email, // Store email for admin lookup
          userName: user.name, // Store name for admin lookup
          subscriptionId: subscription._id,
          store,
          storeTransactionId: paymentTransactionId,
          transactionType: 'charge',
          transactionDate: new Date(),
          amount,
          currency,
          status: 'completed',
          productId,
          description: `Subscription payment for ${product.name}`,
        },
      ],
      { session }
    );
    if (!isProduction) paymentLogger.info('✅ Payment record created:', paymentRecord._id, 'for user:', user.email);

    // 6. Update user with subscription info
    if (!isProduction) paymentLogger.info('👤 Updating user subscription info...');
    user.isSubscribed = true;
    user.subscriptionPlan = productId; // Product ID (e.g., 'buyer_monthly')
    user.subscriptionProductName = product.name; // Human-readable name
    user.subscriptionSource = store; // Track where subscription came from
    user.subscriptionExpiresAt = expirationDate;
    user.subscriptionStartedAt = startDate;
    user.activeSubscriptionId = subscription._id as mongoose.Types.ObjectId;
    user.lastPaymentDate = new Date();
    user.lastPaymentAmount = amount;
    user.totalPaid = (user.totalPaid || 0) + amount;
    user.subscriptionStatus = 'active';

    // Sync subscription embedded object (tier, listingsLimit, status)
    const isEnterprise = productId.includes('enterprise') || productId === 'agency_yearly';
    const isPro = productId.includes('pro_') || productId.includes('seller_pro_');
    const isAgencyAgent = productId.includes('agency_agent') || productId === 'agency_monthly';
    const isYearly = product.billingPeriod === 'yearly';

    if (!user.subscription) {
      user.subscription = {} as any;
    }
    user.subscription.status = 'active';
    user.subscription.expiresAt = expirationDate;
    user.subscription.startDate = startDate;

    if (isEnterprise) {
      user.subscription.tier = 'agency_owner';
      user.subscription.listingsLimit = product.listingsLimit || ENTERPRISE_TIER_LIMITS.LISTINGS;
    } else if (isPro) {
      user.subscription.tier = 'pro';
      user.subscription.listingsLimit = product.listingsLimit || (isYearly ? PRO_TIER_LIMITS.YEARLY.LISTINGS : PRO_TIER_LIMITS.MONTHLY.LISTINGS);
    } else if (isAgencyAgent) {
      user.subscription.tier = 'agency_agent';
      user.subscription.listingsLimit = product.listingsLimit || 30; // Default 30 per month
    }

    // Initialize monthly counter for subscribed users
    if (isEnterprise || isPro || isAgencyAgent) {
      if (!existingSubscription) {
        // New subscription: initialize monthly counter
        user.subscription.listingsCreatedThisMonth = 0;
        user.subscription.monthResetDate = new Date();
        if (!isProduction) paymentLogger.info('🎯 New subscription initialized with monthly counter', {
          userId,
          monthlyAllowance: product.listingsLimit,
        });
      } else {
        // Subscription renewal: reset monthly counter, old listings stay active
        user.subscription.listingsCreatedThisMonth = 0;
        user.subscription.monthResetDate = new Date();

        if (!isProduction) paymentLogger.info('✅ Monthly renewal, counter reset', {
          userId,
          monthlyAllowance: product.listingsLimit,
        });
      }
    }

    user.markModified('subscription');

    // Sync activeListingsLimit to match the plan
    if (user.subscription.listingsLimit) {
      user.activeListingsLimit = user.subscription.listingsLimit;
    }

    // Sync activeRole and primaryRole if user's role is agent/seller but these are stale
    const currentRole = user.role;
    if (currentRole && currentRole !== 'buyer') {
      if (user.activeRole !== currentRole) user.activeRole = currentRole as any;
      if (user.primaryRole !== currentRole) user.primaryRole = currentRole as any;
    }

    await user.save({ session });
    if (!isProduction) paymentLogger.info('✅ User updated with subscription info');

    // 7. Create subscription event
    await SubscriptionEvent.create(
      [
        {
          subscriptionId: subscription._id,
          userId,
          eventType: !existingSubscription ? 'subscription_purchased' : 'subscription_renewed',
          store,
          hasFinancialImpact: true,
          amount,
          currency,
          productId,
          metadata: {
            paymentRecordId: paymentRecord._id,
            expirationDate,
          },
        },
      ],
      { session }
    );

    // Commit the transaction
    await session.commitTransaction();

    if (!isProduction) paymentLogger.info(`✅ Payment processed successfully for user ${userId}`);

    // After successful subscription, handle post-payment logic
    // This runs outside the transaction since it's not critical
    const isEnterpriseProduct = productId.includes('enterprise') || productId === 'agency_yearly';
    const isProProduct = productId.includes('pro_') || productId.includes('seller_pro_');
    const isNewSubscription = !existingSubscription; // true only when no prior subscription was found

    if (isEnterpriseProduct && isNewSubscription) {
      try {
        await generateEnterpriseAgentCoupons(String(userId), user.name || 'Agency Owner', user.email);
        if (!isProduction) paymentLogger.info(`🎟️ Generated agent coupons for Enterprise subscription`);
      } catch (couponError) {
        // Don't fail the subscription if coupon generation fails
        paymentLogger.error('⚠️ Error generating Enterprise agent coupons:', couponError);
      }
    }

    // Initialize promotion coupons immediately so user doesn't wait for monthly cron
    try {
      await initializePromotionCoupons(String(userId), productId, isProProduct, isEnterpriseProduct);
    } catch (couponError) {
      paymentLogger.error('⚠️ Error initializing promotion coupons:', couponError);
    }

    // Generate promotion coupon codes and send email for new Enterprise subscriptions
    if (isEnterpriseProduct && isNewSubscription) {
      try {
        const totalCoupons = product.promotionCoupons;
        const highlightedCoupons = product.highlightedCoupons;
        const premiumCoupons = product.premiumCoupons;
        const featuredCoupons = product.featuredCoupons;

        // Generate actual PromotionCoupon codes for the enterprise user (2-week validity)
        const generatedCodes = await generateProSubscriptionCoupons(
          String(userId),
          highlightedCoupons ?? 0,
          premiumCoupons ?? 0,
          featuredCoupons ?? 0,
          subscription.expirationDate,
          MAX_COUPON_VALIDITY_DAYS_AGENCY,
        );

        // Send the initial promotion coupons email with codes
        await sendMonthlyCouponEmail({
          email: user.email,
          userName: user.name || user.email.split('@')[0],
          planName: product.name ?? 'Enterprise',
          totalCoupons: totalCoupons ?? 0,
          newCoupons: totalCoupons ?? 0,
          rolledOver: 0,
          breakdown: {
            highlighted: highlightedCoupons ?? 0,
            premium: premiumCoupons ?? 0,
            featured: featuredCoupons ?? 0,
          },
          isAgency: true,
          agencyName: user.agencyName || 'Your Agency',
          couponCodes: generatedCodes,
        });
        if (!isProduction) paymentLogger.info(`🎟️ Enterprise promotion coupons generated and emailed to ${user.email}`);
      } catch (couponError) {
        paymentLogger.error('⚠️ Error generating/emailing Enterprise promotion coupons:', couponError);
      }
    }

    // Send welcome email with plan benefits for new Pro subscriptions
    if (isProProduct && isNewSubscription) {
      try {
        const billingPeriod = product.billingPeriod === 'yearly' ? 'yearly' : 'monthly';
        const listingsLimit = product.listingsLimit;
        const totalCoupons = product.promotionCoupons;
        const highlightedCoupons = product.highlightedCoupons;
        const premiumCoupons = product.premiumCoupons;
        const featuredCoupons = product.featuredCoupons;

        // Generate actual PromotionCoupon codes for the user
        const generatedCodes = await generateProSubscriptionCoupons(
          String(userId),
          highlightedCoupons ?? 0,
          premiumCoupons ?? 0,
          featuredCoupons ?? 0,
          subscription.expirationDate,
        );

        await sendProSubscriptionWelcomeEmail({
          email: user.email,
          userName: user.name || user.email.split('@')[0],
          planName: product.name,
          listingsLimit: listingsLimit ?? 0,
          promotionCoupons: {
            total: totalCoupons ?? 0,
            highlighted: highlightedCoupons ?? 0,
            premium: premiumCoupons ?? 0,
            featured: featuredCoupons ?? 0,
          },
          aiInsightsLimit: product.aiInsightsLimit ?? 0,
          aiMessagesLimit: product.aiMessagesLimit ?? -1,
          savedSearchesLimit: product.savedSearchesLimit ?? -1,
          billingPeriod,
          expiresAt: subscription.expirationDate,
          // Coupon codes are sent in a dedicated follow-up email below
        });
        if (!isProduction) paymentLogger.info(`📧 Pro welcome email sent to ${user.email}`);

        // Also send the initial monthly coupons email right away
        await sendMonthlyCouponEmail({
          email: user.email,
          userName: user.name || user.email.split('@')[0],
          planName: product.name,
          totalCoupons: totalCoupons ?? 0,
          newCoupons: totalCoupons ?? 0,
          rolledOver: 0,
          breakdown: {
            highlighted: highlightedCoupons ?? 0,
            premium: premiumCoupons ?? 0,
            featured: featuredCoupons ?? 0,
          },
          couponCodes: generatedCodes,
        });
        if (!isProduction) paymentLogger.info(`🎟️ Initial coupons email sent to ${user.email}`);
      } catch (emailError) {
        paymentLogger.error('⚠️ Error sending Pro welcome/coupons email:', emailError);
      }
    }

    // Send receipt/invoice email with transaction details
    try {
      const billingPeriod = product.billingPeriod === 'yearly' ? 'yearly' : 'monthly';
      const invoiceDescription = params.discountCode
        ? `${product.name} (Coupon: ${params.discountCode})`
        : product.name;

      await sendSubscriptionInvoice(
        user.email,
        user.name || 'Customer',
        {
          planName: invoiceDescription,
          amount: params.originalAmount != null ? params.originalAmount : amount,
          currency: currency || 'EUR',
          billingPeriod,
          orderId: String(paymentRecord._id),
          subscriptionStartDate: startDate,
          nextBillingDate: subscription.expirationDate,
          autoRenewing: subscription.autoRenewing ?? true,
        }
      );
      if (!isProduction) paymentLogger.info(`📧 Receipt email sent to ${user.email}`);
    } catch (emailError) {
      // Don't fail the subscription if email fails
      paymentLogger.error('⚠️ Error sending receipt email:', emailError);
    }

    return {
      success: true,
      subscription,
      paymentRecord,
      user,
      message: 'Payment processed and subscription activated',
    };
  } catch (error: any) {
    // Rollback all changes if anything fails
    await session.abortTransaction();
    paymentLogger.error('❌ Payment processing failed:', error);

    throw new Error(`Payment processing failed: ${error.message}`);
  } finally {
    session.endSession();
  }
}

/**
 * Cancel a subscription and update all related records
 */
export async function cancelSubscriptionSecurely(
  subscriptionId: string | mongoose.Types.ObjectId,
  userId: string | mongoose.Types.ObjectId,
  reason?: string
): Promise<{ success: boolean; message: string }> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Find subscription
    const subscription = await Subscription.findOne({
      _id: subscriptionId,
      userId,
    }).session(session);

    if (!subscription) {
      throw new Error('Subscription not found');
    }

    // Update subscription
    subscription.status = 'pending_cancellation';
    subscription.autoRenewing = false;
    subscription.willCancelAt = subscription.expirationDate;
    subscription.canceledAt = new Date();
    subscription.cancellationReason = reason;
    await subscription.save({ session });

    // Update user (but don't clear subscription fields until it actually expires)
    const user = await User.findById(userId).session(session);
    if (user) {
      user.subscriptionStatus = 'canceled';
      // Keep subscription fields active until expiration
      await user.save({ session });
    }

    // Create event
    await SubscriptionEvent.create(
      [
        {
          subscriptionId: subscription._id,
          userId,
          eventType: 'subscription_canceled',
          store: subscription.store,
          metadata: {
            reason,
            willExpireAt: subscription.expirationDate,
          },
        },
      ],
      { session }
    );

    await session.commitTransaction();

    return {
      success: true,
      message: 'Subscription will be canceled at the end of the billing period',
    };
  } catch (error: any) {
    await session.abortTransaction();
    throw new Error(`Cancellation failed: ${error.message}`);
  } finally {
    session.endSession();
  }
}

/**
 * Revoke an agency-coupon subscription when an agent leaves or is removed from an agency.
 * Immediately cancels the subscription, downgrades to free tier, and frees the coupon.
 * Only affects store='agency_coupon' subscriptions — self-paid subscriptions are untouched.
 * All operations are atomic within a MongoDB transaction.
 */
export async function revokeAgencyCouponSubscription(
  userId: string | mongoose.Types.ObjectId,
  agencyId: string | mongoose.Types.ObjectId
): Promise<{ revoked: boolean; message: string }> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Handle both ObjectId and string userId formats for compatibility
    // (getCurrentSubscription uses the same pattern — without this, the query
    // may silently miss the document when called with a plain string from
    // req.params, leaving an orphaned active Subscription behind.)
    const userIdVariants = [userId, String(userId)];
    try {
      userIdVariants.push(new mongoose.Types.ObjectId(String(userId)));
    } catch { /* invalid ObjectId string — ignore */ }

    const subscription = await Subscription.findOne({
      userId: { $in: userIdVariants },
      store: 'agency_coupon',
      status: { $in: ['active', 'pending_cancellation', 'grace'] },
    }).session(session);

    let subscriptionCanceled = false;

    if (subscription) {
      // Cancel the subscription immediately (not pending_cancellation)
      subscription.status = 'canceled';
      subscription.autoRenewing = false;
      subscription.canceledAt = new Date();
      subscription.expirationDate = new Date(); // Expire immediately so /subscriptions/current won't return it
      subscription.cancellationReason = 'Agent left/removed from agency';
      await subscription.save({ session });
      subscriptionCanceled = true;

      // Create audit event
      await SubscriptionEvent.create(
        [{
          subscriptionId: subscription._id,
          userId,
          eventType: 'subscription_canceled',
          store: 'agency_coupon',
          metadata: {
            reason: 'Agent left/removed from agency',
            agencyId: String(agencyId),
            immediateRevocation: true,
          },
        }],
        { session }
      );
    }

    // Downgrade user to free tier (always, even if no subscription found)
    const user = await User.findById(userId).session(session);
    if (user) {
      user.subscription = {
        ...user.subscription,
        tier: 'free' as any,
        status: 'expired' as any,
        listingsLimit: FREE_TIER_LIMITS.LISTINGS,
        savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
        promotionCoupons: {
          monthly: FREE_TIER_LIMITS.PROMOTION_COUPONS,
          available: FREE_TIER_LIMITS.PROMOTION_COUPONS,
          used: 0,
          rollover: 0,
          lastRefresh: new Date(),
        },
        expiresAt: undefined,
      };
      user.subscriptionStatus = 'expired';
      await user.save({ session });
    }

    // Free up the agency coupon for reassignment (always, regardless of subscription)
    const agency = await Agency.findById(agencyId).session(session);
    if (agency?.agentCoupons) {
      const coupon = agency.agentCoupons.find(
        (c: any) => c.usedBy && String(c.usedBy) === String(userId) && c.status === 'used'
      );
      if (coupon) {
        coupon.status = 'available';
        coupon.usedBy = undefined;
        coupon.usedAt = undefined;
        await agency.save({ session });
        paymentLogger.info(`Agency coupon ${coupon.code} freed for reassignment (user ${userId})`);
      }
    }

    await session.commitTransaction();

    paymentLogger.info(`Agency coupon subscription revoked for user ${userId} (agency ${agencyId}), subscription canceled: ${subscriptionCanceled}`);
    return { revoked: true, message: 'Agency coupon subscription revoked and user downgraded to free tier' };
  } catch (error: any) {
    await session.abortTransaction();
    paymentLogger.error(`Failed to revoke agency coupon subscription for user ${userId}:`, error);
    throw new Error(`Agency coupon revocation failed: ${error.message}`);
  } finally {
    session.endSession();
  }
}

/**
 * Check and update expired subscriptions
 * Should be run by a cron job daily
 * Includes retry logic for MongoDB transient transaction errors (WriteConflict)
 */
const GRACE_PERIOD_DAYS = 7;
const FRONTEND_BASE_URL = process.env.FRONTEND_URL || 'https://balkanestateai.com';

export async function updateExpiredSubscriptions(maxRetries = 3): Promise<number> {
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const session = await mongoose.startSession();
    session.startTransaction();

    const expiredUsers: { userId: string; email: string; name: string; planName: string }[] = [];
    const gracePeriodUsers: { userId: string; email: string; name: string; planName: string; gracePeriodEndDate: Date }[] = [];

    try {
      const now = new Date();
      let updatedCount = 0;

      // Handle 'active' subscriptions: respect autoRenewing flag
      const activeExpired = await Subscription.find({
        status: 'active',
        expirationDate: { $lt: now },
      }).session(session);

      for (const subscription of activeExpired) {
        const user = await User.findById(subscription.userId).session(session);

        // Web subscriptions with auto-renewal ON → grace period instead of immediate expiry
        if (subscription.autoRenewing && subscription.store === 'web') {
          const gracePeriodEndDate = new Date(now);
          gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + GRACE_PERIOD_DAYS);

          subscription.status = 'grace';
          subscription.gracePeriodEndDate = gracePeriodEndDate;
          await subscription.save({ session });

          if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
            // Keep user's subscription active during grace period
            if (user.subscription) {
              user.subscription.status = 'grace';
              user.markModified('subscription');
            }
            user.subscriptionStatus = 'grace';
            await user.save({ session });

            gracePeriodUsers.push({
              userId: String(user._id),
              email: user.email,
              name: user.name || 'Customer',
              planName: user.subscriptionProductName || subscription.productId || 'subscription',
              gracePeriodEndDate,
            });
          }

          await SubscriptionEvent.create([{
            subscriptionId: subscription._id,
            userId: subscription.userId,
            eventType: 'subscription_grace_period_started',
            store: subscription.store,
            metadata: { gracePeriodEndDate, reason: 'auto_renewal_pending' },
          }], { session });

          updatedCount++;
        } else {
          // Auto-renewal OFF or non-web: expire immediately
          subscription.status = 'expired';
          await subscription.save({ session });

          if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
            expiredUsers.push({
              userId: String(user._id),
              email: user.email,
              name: user.name || 'Customer',
              planName: subscription.productId || 'subscription',
            });

            clearUserPlan(user);
            await user.save({ session });
          }

          await SubscriptionEvent.create([{
            subscriptionId: subscription._id,
            userId: subscription.userId,
            eventType: 'subscription_expired',
            store: subscription.store,
            metadata: { expiredAt: now },
          }], { session });

          updatedCount++;
        }
      }

      // Handle 'grace' subscriptions whose grace period has ended
      const graceExpired = await Subscription.find({
        status: 'grace',
        gracePeriodEndDate: { $lt: now },
      }).session(session);

      for (const subscription of graceExpired) {
        subscription.status = 'expired';
        await subscription.save({ session });

        const user = await User.findById(subscription.userId).session(session);
        if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
          expiredUsers.push({
            userId: String(user._id),
            email: user.email,
            name: user.name || 'Customer',
            planName: user.subscriptionProductName || subscription.productId || 'subscription',
          });

          clearUserPlan(user);
          await user.save({ session });
        }

        await SubscriptionEvent.create([{
          subscriptionId: subscription._id,
          userId: subscription.userId,
          eventType: 'subscription_expired',
          store: subscription.store,
          metadata: { expiredAt: now, reason: 'grace_period_ended' },
        }], { session });

        updatedCount++;
      }

      await session.commitTransaction();
      session.endSession();

      // Post-commit: send grace period renewal reminders
      for (const { email, name, planName, gracePeriodEndDate } of gracePeriodUsers) {
        try {
          await sendRenewalReminderEmail({
            email,
            userName: name,
            planName,
            gracePeriodEndDate,
            renewalUrl: `${FRONTEND_BASE_URL}/account?tab=subscription`,
          });
        } catch (emailError) {
          paymentLogger.error(`Failed to send renewal reminder email to ${email}:`, emailError);
        }
      }

      // Post-commit: send expiration notifications
      for (const { userId, email, name, planName } of expiredUsers) {
        try {
          await sendSubscriptionExpired(email, name, planName);
        } catch (emailError) {
          paymentLogger.error(`Failed to send subscription expired email to ${email}:`, emailError);
        }

        try {
          await createNotificationWithPush({
            userId,
            type: 'subscription_expiring',
            title: 'Subscription Expired',
            message: `Your ${planName} subscription has expired. Your account has been downgraded to the free plan.`,
            icon: 'alert-circle',
            priority: 'high',
            data: { actionUrl: '/account', actionLabel: 'Resubscribe' },
          });
        } catch (notifError) {
          paymentLogger.error(`Failed to create subscription expired notification for user ${userId}:`, notifError);
        }
      }

      return updatedCount;
    } catch (error: any) {
      await session.abortTransaction();
      session.endSession();
      lastError = error;

      const isTransientError =
        error.errorLabels?.includes('TransientTransactionError') ||
        error.code === 112;

      if (isTransientError && attempt < maxRetries) {
        const delay = Math.pow(2, attempt - 1) * 100;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      throw error;
    }
  }

  throw lastError;
}

/**
 * Verify payment integrity - ensures payment records match subscriptions
 */
export async function verifyPaymentIntegrity(
  userId: string | mongoose.Types.ObjectId
): Promise<{
  valid: boolean;
  issues: string[];
}> {
  const issues: string[] = [];

  try {
    const user = await User.findById(userId);
    if (!user) {
      issues.push('User not found');
      return { valid: false, issues };
    }

    // Check if user claims to be subscribed
    if (user.isSubscribed) {
      // Verify active subscription exists
      const subscription = await Subscription.findById(user.activeSubscriptionId);
      if (!subscription) {
        issues.push('User has isSubscribed=true but no active subscription found');
      }

      // Verify subscription is actually active
      if (subscription && !subscription.isActive()) {
        issues.push('User has isSubscribed=true but subscription is not active');
      }

      // Verify expiration date matches
      if (
        user.subscriptionExpiresAt &&
        subscription &&
        user.subscriptionExpiresAt.getTime() !== subscription.expirationDate.getTime()
      ) {
        issues.push('User expiration date does not match subscription expiration date');
      }

      // Verify at least one payment exists
      const paymentCount = await PaymentRecord.countDocuments({
        userId,
        subscriptionId: subscription?._id,
        status: 'completed',
      });

      if (paymentCount === 0) {
        issues.push('Active subscription found but no completed payments');
      }
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  } catch (error: any) {
    issues.push(`Verification error: ${error.message}`);
    return { valid: false, issues };
  }
}

/**
 * Initialize promotion coupons immediately when a user subscribes.
 * Ensures users get their promotion coupons right away instead of
 * waiting for the monthly cron job on the 1st.
 */
async function initializePromotionCoupons(
  userId: string,
  productId: string,
  isProProduct: boolean,
  isEnterpriseProduct: boolean
): Promise<void> {
  const now = new Date();

  if (isProProduct) {
    // Get the Pro product config for coupon amounts - use actual subscribed product, fallback to pro_monthly
    const proProduct = await Product.findOne({ productId }).lean()
      ?? await Product.findOne({ productId: 'pro_monthly' }).lean();
    const monthlyAmount = proProduct?.promotionCoupons || 3;
    const highlightedAmount = proProduct?.highlightedCoupons || 2;
    const premiumAmount = proProduct?.premiumCoupons || 1;

    // Check if user already has coupons (renewal - don't overwrite)
    const user = await User.findById(userId);
    if (user?.proSubscription?.promotionCoupons?.available && user.proSubscription.promotionCoupons.available > 0) {
      if (!isProduction) paymentLogger.info('✅ Pro user already has promotion coupons, skipping initialization');
      return;
    }

    await User.findByIdAndUpdate(userId, {
      'proSubscription.promotionCoupons': {
        monthly: monthlyAmount,
        available: monthlyAmount,
        used: 0,
        rollover: 0,
        lastRefresh: now,
        highlightCoupons: highlightedAmount,
        usedHighlightCoupons: 0,
      },
    });

    paymentLogger.info(`🎟️ Initialized ${monthlyAmount} promotion coupons for Pro user ${userId} (${highlightedAmount} highlighted, ${premiumAmount} premium)`);
  }

  if (isEnterpriseProduct) {
    // Get the Enterprise product config for coupon amounts
    const agencyProduct = await Product.findOne({ productId: 'agency_yearly' }).lean();
    const monthlyAmount = agencyProduct?.promotionCoupons || 5;

    // Find the user's agency
    const user = await User.findById(userId);
    if (!user?.agencyId) {
      if (!isProduction) paymentLogger.info('📋 No agency found yet - promotion coupons will be initialized when agency is created');
      return;
    }

    const agency = await Agency.findById(user.agencyId);
    if (!agency) return;

    // Check if agency already has coupons (renewal - don't overwrite)
    if (agency.promotionCoupons?.available > 0) {
      if (!isProduction) paymentLogger.info('✅ Agency already has promotion coupons, skipping initialization');
      return;
    }

    agency.promotionCoupons = {
      monthly: monthlyAmount,
      available: monthlyAmount,
      used: 0,
      lastRefresh: now,
    };

    await agency.save();

    paymentLogger.info(`🎟️ Initialized ${monthlyAmount} promotion coupons for agency ${agency.name}`);
  }
}

/**
 * Generate agent coupon codes for new Enterprise subscriptions
 * Creates 5 coupon codes and sends email to the agency owner
 */
/**
/**
 * Maximum validity period for generated promotion coupons.
 * Pro users get 30 days, agencies/enterprise get 14 days (2 weeks).
 */
const MAX_COUPON_VALIDITY_DAYS_PRO = 30;
const MAX_COUPON_VALIDITY_DAYS_AGENCY = 14;

/**
 * Generate PromotionCoupon records for a new Pro subscriber.
 * Returns an array of { tier, code } objects to embed in the welcome email.
 */
async function generateProSubscriptionCoupons(
  userId: string,
  highlightedCount: number,
  premiumCount: number,
  featuredCount: number,
  validUntil: Date,
  maxValidityDays: number = MAX_COUPON_VALIDITY_DAYS_PRO,
): Promise<Array<{ tier: 'highlight' | 'premium' | 'featured'; code: string }>> {
  const results: Array<{ tier: 'highlight' | 'premium' | 'featured'; code: string }> = [];

  // Cap validity to maxValidityDays from now regardless of what the
  // caller passed (end-of-month or subscription expiry can exceed the limit).
  const maxExpiry = new Date(Date.now() + maxValidityDays * 24 * 60 * 60 * 1000);
  const cappedValidUntil = validUntil < maxExpiry ? validUntil : maxExpiry;

  const tiers: Array<{ tier: 'highlight' | 'premium' | 'featured'; count: number }> = [
    { tier: 'highlight', count: highlightedCount },
    { tier: 'premium', count: premiumCount },
    { tier: 'featured', count: featuredCount },
  ];

  for (const { tier, count } of tiers) {
    for (let i = 0; i < count; i++) {
      const prefix = tier === 'highlight' ? 'HL' : tier === 'premium' ? 'PR' : 'FT';
      const code = `${prefix}-${userId.slice(-5).toUpperCase()}-${generateSecureRandomString(6).toUpperCase()}`;

      await PromotionCoupon.create({
        code,
        description: `Pro subscription ${tier} coupon for user ${userId}`,
        discountType: 'percentage',
        discountValue: 100,
        validFrom: new Date(),
        validUntil: cappedValidUntil,
        status: 'active',
        maxTotalUses: 1,   // single-use only
        maxUsesPerUser: 1, // single-use only
        applicableTiers: [tier],
        isPublic: false,
        generatedForUserId: new mongoose.Types.ObjectId(userId),
        notes: `Auto-generated for userId:${userId}`,
      });

      results.push({ tier, code });
    }
  }

  return results;
}

async function generateEnterpriseAgentCoupons(
  userId: string,
  ownerName: string,
  ownerEmail: string
): Promise<void> {
  // Find or create agency for this user
  let agency = await Agency.findOne({ ownerId: userId });

  if (!agency) {
    // If no agency exists yet, the coupons will be generated when they create the agency
    if (!isProduction) paymentLogger.info('📋 No agency found yet - coupons will be generated when agency is created');
    return;
  }

  // Check if coupons already exist (in case of duplicate calls)
  const existingAvailableCoupons = agency.agentCoupons.filter(
    (c: any) => c.status === 'available'
  ).length;

  if (existingAvailableCoupons >= 5) {
    if (!isProduction) paymentLogger.info('✅ Agency already has 5 available coupons');
    return;
  }

  // Generate coupon codes (up to 5 total)
  const couponsToGenerate = 5 - existingAvailableCoupons;
  const newCoupons: Array<{ code: string; expiresAt: Date }> = [];

  for (let i = 0; i < couponsToGenerate; i++) {
    const code = agency.generateCouponCode();
    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1); // Valid for 1 year

    agency.agentCoupons.push({
      code,
      generatedAt: new Date(),
      expiresAt,
      status: 'available',
    } as any);

    newCoupons.push({ code, expiresAt });
  }

  // Update agency subscription status
  agency.subscription = {
    ...agency.subscription,
    status: 'active',
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
    autoRenew: true,
  };

  await agency.save();

  if (!isProduction) paymentLogger.info(`✅ Generated ${couponsToGenerate} agent coupons for agency ${agency.name}`);

  // Send emails with the coupon codes and welcome message
  try {
    // Fetch Enterprise product to get coupon breakdown values
    const enterpriseProduct = await Product.findOne({ productId: 'agency_yearly' }).lean();
    const promotionCoupons = {
      total: enterpriseProduct?.promotionCoupons || 5,
      premium: enterpriseProduct?.premiumCoupons || 2,
      highlighted: enterpriseProduct?.highlightedCoupons || 2,
      featured: enterpriseProduct?.featuredCoupons || 1,
    };

    // Send agent registration coupons email
    await sendAgentRegistrationCouponsEmail({
      email: ownerEmail,
      ownerName,
      agencyName: agency.name,
      coupons: newCoupons,
    });
    // Sent agent registration coupons email

    // Send welcome/thank you email with promotion coupon breakdown
    await sendEnterpriseWelcomeEmail({
      email: ownerEmail,
      ownerName,
      agencyName: agency.name,
      promotionCoupons,
      agentCoupons: enterpriseProduct?.agentCoupons || 5,
      teamMembersLimit: enterpriseProduct?.teamMembersLimit || 5,
      listingsLimit: enterpriseProduct?.listingsLimit || 750,
    });
    // Sent Enterprise welcome email with coupon breakdown
  } catch (emailError) {
    paymentLogger.error('⚠️ Failed to send Enterprise emails:', emailError);
    // Don't throw - coupons were still generated successfully
  }
}

/**
 * Find subscriptions expiring within the next 5 hours and send warning emails/notifications.
 * Marks each subscription so the warning is only sent once.
 */
export async function checkExpiringSoonSubscriptions(): Promise<number> {
  const now = new Date();
  const fiveHoursFromNow = new Date(now.getTime() + 5 * 60 * 60 * 1000);

  // Find active subscriptions expiring within 5 hours that haven't received the warning yet
  const expiringSoon = await Subscription.find({
    status: { $in: ['active', 'grace'] },
    expirationDate: { $gt: now, $lte: fiveHoursFromNow },
    expiryWarningSent: { $ne: true },
  });

  let notified = 0;
  for (const subscription of expiringSoon) {
    try {
      const user = await User.findById(subscription.userId).select('email name').lean();
      if (!user) continue;

      const planName = subscription.productId || 'Pro';

      // Send warning email (non-blocking)
      sendSubscriptionExpiringSoon(user.email, user.name || 'there', planName, subscription.expirationDate).catch(
        err => paymentLogger.error(`Failed to send expiry warning email to ${user.email}:`, err)
      );

      // Send in-app notification
      createNotificationWithPush({
        userId: String(subscription.userId),
        type: 'subscription_expiring',
        title: 'Subscription Expiring Soon',
        message: `Your ${planName} subscription expires in less than 5 hours. Renew now to keep your premium access.`,
        icon: 'clock',
        priority: 'high',
        data: {
          actionUrl: '/account',
          actionLabel: 'Renew Now',
        },
      }).catch(err =>
        paymentLogger.error(`Failed to send expiry warning notification for user ${String(subscription.userId)}:`, err)
      );

      // Mark warning as sent
      await Subscription.updateOne({ _id: subscription._id }, { $set: { expiryWarningSent: true } });
      notified++;
    } catch (err) {
      paymentLogger.error(`Error processing expiry warning for subscription ${String(subscription._id)}:`, err);
    }
  }

  return notified;
}

export { generateEnterpriseAgentCoupons, generateProSubscriptionCoupons };

export default {
  processSubscriptionPayment,
  cancelSubscriptionSecurely,
  updateExpiredSubscriptions,
  checkExpiringSoonSubscriptions,
  verifyPaymentIntegrity,
  generateEnterpriseAgentCoupons,
  generateProSubscriptionCoupons,
};
