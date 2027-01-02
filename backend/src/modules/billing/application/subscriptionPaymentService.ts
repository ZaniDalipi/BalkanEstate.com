import mongoose from 'mongoose';
import { User } from '../../users/models';
import Subscription from '../infrastructure/models/Subscription';
import PaymentRecord from '../infrastructure/models/PaymentRecord';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import Product from '../infrastructure/models/Product';
import { sendSubscriptionInvoice, sendProSubscriptionWelcomeEmail, sendMonthlyCouponEmail } from '../../notifications';
import { generateSecureRandomString } from '../../../shared/utils/secureRandom';
import { paymentLogger } from '../../../infrastructure/logging/logger';
import { PRO_TIER_LIMITS, ENTERPRISE_TIER_LIMITS } from '../domain/subscriptionConstants';
import { isProduction } from './billingRuntime';
import { generateEnterpriseAgentCoupons, generateProSubscriptionCoupons, initializePromotionCoupons } from './planCoupons';
import { periodEnd, renewalStart } from '../domain/plan';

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

const MAX_COUPON_VALIDITY_DAYS_AGENCY = 14;
