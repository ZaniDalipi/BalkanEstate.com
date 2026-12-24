import mongoose from 'mongoose';
import { User } from '../../users/models';
import Product from '../infrastructure/models/Product';
import { Agency } from '../../agencies/models';
import PromotionCoupon from '../infrastructure/models/PromotionCoupon';
import { sendAgentRegistrationCouponsEmail, sendEnterpriseWelcomeEmail } from '../../notifications';
import { generateSecureRandomString } from '../../../shared/utils/secureRandom';
import { paymentLogger } from '../../../infrastructure/logging/logger';
import { isProduction } from './billingRuntime';

/**
 * Initialize promotion coupons immediately when a user subscribes.
 * Ensures users get their promotion coupons right away instead of
 * waiting for the monthly cron job on the 1st.
 */
export async function initializePromotionCoupons(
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

/**
 * Generate PromotionCoupon records for a new Pro subscriber.
 * Returns an array of { tier, code } objects to embed in the welcome email.
 */
export async function generateProSubscriptionCoupons(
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

export async function generateEnterpriseAgentCoupons(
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
