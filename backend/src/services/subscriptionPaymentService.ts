import mongoose from 'mongoose';
import User from '../models/User';
import Subscription, { type ISubscription } from '../models/Subscription';
import PaymentRecord from '../models/PaymentRecord';
import SubscriptionEvent from '../models/SubscriptionEvent';
import Product from '../models/Product';
import Agency from '../models/Agency';
import { sendSubscriptionInvoice, sendProSubscriptionWelcomeEmail, sendMonthlyCouponEmail, sendSubscriptionExpired, sendSubscriptionExpiringSoon, sendRenewalReminderEmail } from './emailService';
import { createNotificationWithPush } from './engagementService';
import { generateSecureRandomString } from '../utils/secureRandom';
import { isAgencyAgentProduct } from '../utils/planListingLimit';
import { paymentLogger } from '../utils/logger';
import { welcomeOwnAgency } from '../modules/agencies';
import { planChanged } from '../modules/billing/infrastructure/planChange';
import { planKindOf, replacesPlan } from '../modules/billing/domain/planAccess';
import { clearUserPlan } from '../modules/billing/infrastructure/userPlan';
import { agencyCoupons, proCoupons } from '../modules/promotions';
import { periodEnd, renewalStart } from '../modules/billing/domain/plan';
import { HIDE_AFTER_DAYS } from '../modules/properties/domain/extraListings';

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
  /** They got an invoice of ours for it, so no second receipt goes out. */
  hasInvoice?: boolean;
  /** For purchases in a mobile app: what stays the same for all renewals, and the end the store gives. */
  storeKey?: string;
  periodEndsAt?: Date;
}

export interface ProcessPaymentResult {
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

    // The new plan replaces what it is an upgrade of. An agency's plan, or one from its code, runs next to a Pro.
    if (!existingSubscription) {
      const otherActiveSubscriptions = (await Subscription.find({
        userId,
        productId: { $ne: productId },
        status: { $in: ['active', 'grace', 'pending_cancellation'] },
      }).session(session)).filter((other) => replacesPlan(productId, other.productId));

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
      if (existingSubscription.store === 'agency_creation') {
        // The agency's free year goes on as a paid one
        const token = `web_${userId}_${Date.now()}_${generateSecureRandomString(8).toLowerCase()}`;
        existingSubscription.set({ store, purchaseToken: token, transactionId: token });
      }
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

    // 6. The account points to what was paid; what that gives is written by planChanged below, in one place for every plan
    user.activeSubscriptionId = subscription._id as mongoose.Types.ObjectId;
    user.lastPaymentDate = new Date();
    user.lastPaymentAmount = amount;
    user.totalPaid = (user.totalPaid || 0) + amount;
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
    await planChanged(userId);

    if (!isProduction) paymentLogger.info(`✅ Payment processed successfully for user ${userId}`);

    // After successful subscription, handle post-payment logic
    // This runs outside the transaction since it's not critical
    const isEnterpriseProduct = productId.includes('enterprise') || productId === 'agency_yearly';
    const isProProduct = productId.includes('pro_') || productId.includes('seller_pro_');
    const isNewSubscription = !existingSubscription; // true only when no prior subscription was found

    if (isEnterpriseProduct && isNewSubscription) {
      try {
        await welcomeOwnAgency(userId);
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

        const { usable: generatedCodes } = await agencyCoupons(String(userId), product, subscription.expirationDate);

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

        const { usable: generatedCodes } = await proCoupons(String(userId), product, subscription.expirationDate);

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
          imageDescriptionLimit: product.imageDescriptionLimit ?? -1,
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
    if (!params.hasInvoice) try {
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
      user: (await User.findById(userId)) ?? user,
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
 * Check and update expired subscriptions
 * Should be run by a cron job daily
 * Includes retry logic for MongoDB transient transaction errors (WriteConflict)
 */
const GRACE_PERIOD_DAYS = 7;
const FRONTEND_BASE_URL = process.env.FRONTEND_URL || 'https://balkanestateai.com';

/** The end of an agency's plan is told once, with what it means for the agency, and not as a plan of the person. */
const agencyTells = async ({ productId, userId, keepsWithoutAgency }: ISubscription): Promise<boolean> => {
  if (isAgencyAgentProduct(productId)) return !keepsWithoutAgency;
  if (planKindOf(productId) === 'agency') return !!(await Agency.exists({ ownerId: userId }));
  // An agent whose Pro ended hears what happens to their place, which says more than "you are on the free plan"
  return !!(await Agency.exists({ agents: userId, ownerId: { $ne: userId }, 'subscription.status': { $in: ['active', 'trial'] }, 'subscription.expiresAt': { $gt: new Date() } }));
};

export async function updateExpiredSubscriptions(maxRetries = 3): Promise<number> {
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const session = await mongoose.startSession();
    session.startTransaction();

    const expiredUsers: { userId: string; email: string; name: string; planName: string }[] = [];
    const planOver = new Set<string>();
    const gracePeriodUsers: { userId: string; email: string; name: string; planName: string; gracePeriodEndDate: Date }[] = [];

    try {
      const now = new Date();
      let updatedCount = 0;

      // Handle 'active' subscriptions: respect autoRenewing flag. One the person cancelled runs out here as well.
      const activeExpired = await Subscription.find({
        status: { $in: ['active', 'pending_cancellation'] },
        expirationDate: { $lt: now },
      }).session(session);

      for (const subscription of activeExpired) {
        planOver.add(String(subscription.userId));
        const user = await User.findById(subscription.userId).session(session);

        // Web subscriptions with auto-renewal ON → grace period instead of immediate expiry
        if (subscription.status === 'active' && subscription.autoRenewing && subscription.store === 'web') {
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
            if (!(await agencyTells(subscription))) expiredUsers.push({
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
        planOver.add(String(subscription.userId));
        subscription.status = 'expired';
        await subscription.save({ session });

        const user = await User.findById(subscription.userId).session(session);
        if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
          if (!(await agencyTells(subscription))) expiredUsers.push({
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
      // Their seat in an agency and their listings follow
      for (const userId of planOver) await planChanged(userId);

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
            title: 'Your plan has ended',
            message: `Your ${planName} plan has ended. You are on the free plan now. If you have more listings online than it allows, the extra ones are hidden after ${HIDE_AFTER_DAYS} days, not deleted. In My Account you can choose which ones stay.`,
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

export default {
  processSubscriptionPayment,
  cancelSubscriptionSecurely,
  updateExpiredSubscriptions,
  checkExpiringSoonSubscriptions,
  verifyPaymentIntegrity,
};
