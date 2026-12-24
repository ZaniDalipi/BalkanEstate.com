import { Request, Response } from 'express';
import { sendTestMonthlyCouponEmail, sendTestAgencyCouponEmail, runMonthlyCouponRefreshManually, generateProSubscriptionCoupons } from '../../billing';
import { emailService, sendProSubscriptionWelcomeEmail, sendMonthlyCouponEmail, sendSubscriptionInvoice } from '../../notifications';
import { PaymentRecord, Product, Subscription } from '../../billing/models';
import { User } from '../../users/models';
import { triggerDailyReportManually } from '../application/dailyActivityReportJob';

// Send test monthly coupon email (Pro user)
export const sendTestMonthlyCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!emailService.isConfigured) {
      res.status(503).json({ message: 'No email provider configured. Set RESEND_API_KEY or SMTP credentials.' });
      return;
    }

    const { email, userName } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    await sendTestMonthlyCouponEmail(email, userName || 'Test User');
    res.json({ success: true, message: `Test monthly coupon email sent to ${email}` });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send test email', error: String(error) });
  }
};

// Send test agency coupon email
export const sendTestAgencyCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!emailService.isConfigured) {
      res.status(503).json({ message: 'No email provider configured. Set RESEND_API_KEY or SMTP credentials.' });
      return;
    }

    const { email, userName, agencyName } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    await sendTestAgencyCouponEmail(email, userName || 'Test User', agencyName || 'Test Agency');
    res.json({ success: true, message: `Test agency coupon email sent to ${email}` });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send test email', error: String(error) });
  }
};

// Run monthly coupon refresh manually (for testing)
export const runMonthlyCouponRefresh = async (_req: Request, res: Response): Promise<void> => {
  try {
    if (!emailService.isConfigured) {
      res.status(503).json({ message: 'No email provider configured. Set RESEND_API_KEY or SMTP credentials.' });
      return;
    }

    await runMonthlyCouponRefreshManually();
    res.json({ success: true, message: 'Monthly coupon refresh completed' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to run monthly refresh', error: String(error) });
  }
};

// Resend Pro subscription welcome + coupons email (with generated codes) + invoice to a user
export const resendProWelcome = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!emailService.isConfigured) {
      res.status(503).json({ message: 'No email provider configured. Set RESEND_API_KEY or SMTP credentials.' });
      return;
    }

    const { email } = req.body;
    if (!email) {
      res.status(400).json({ message: 'email is required' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(404).json({ message: `No user found with email: ${email}` });
      return;
    }

    const subscription = await Subscription.findOne({
      userId: user._id,
      status: { $in: ['active', 'trial', 'grace', 'pending_cancellation'] },
    }).sort({ expirationDate: -1 });

    if (!subscription) {
      res.status(404).json({ message: `No active subscription found for ${email}` });
      return;
    }

    const product = await Product.findOne({ productId: subscription.productId });
    if (!product) {
      res.status(404).json({ message: `Product not found: ${subscription.productId}` });
      return;
    }

    const billingPeriod = product.billingPeriod === 'yearly' ? 'yearly' : 'monthly';
    const totalCoupons = product.promotionCoupons ?? 0;
    const highlightedCoupons = product.highlightedCoupons ?? 0;
    const premiumCoupons = product.premiumCoupons ?? 0;
    const featuredCoupons = product.featuredCoupons ?? 0;

    // Generate actual PromotionCoupon codes
    const generatedCodes = await generateProSubscriptionCoupons(
      String(user._id),
      highlightedCoupons,
      premiumCoupons,
      featuredCoupons,
      subscription.expirationDate,
    );

    await sendProSubscriptionWelcomeEmail({
      email: user.email,
      userName: user.name || user.email.split('@')[0],
      planName: product.name,
      listingsLimit: product.listingsLimit ?? 0,
      promotionCoupons: {
        total: totalCoupons,
        highlighted: highlightedCoupons,
        premium: premiumCoupons,
        featured: featuredCoupons,
      },
      aiInsightsLimit: product.aiInsightsLimit ?? 0,
      aiMessagesLimit: product.aiMessagesLimit ?? -1,
      savedSearchesLimit: product.savedSearchesLimit ?? -1,
      billingPeriod,
      expiresAt: subscription.expirationDate,
      couponCodes: generatedCodes,
    });

    await sendMonthlyCouponEmail({
      email: user.email,
      userName: user.name || user.email.split('@')[0],
      planName: product.name,
      totalCoupons,
      newCoupons: totalCoupons,
      rolledOver: 0,
      breakdown: { highlighted: highlightedCoupons, premium: premiumCoupons, featured: featuredCoupons },
      couponCodes: generatedCodes,
    });

    // Also send the invoice
    const paymentRecord = await PaymentRecord.findOne({ userId: user._id })
      .sort({ createdAt: -1 });

    if (paymentRecord) {
      await sendSubscriptionInvoice(user.email, user.name || 'Customer', {
        planName: product.name,
        amount: paymentRecord.amount,
        currency: paymentRecord.currency || 'EUR',
        billingPeriod,
        orderId: String(paymentRecord._id),
        subscriptionStartDate: subscription.startDate,
        nextBillingDate: subscription.expirationDate,
        autoRenewing: subscription.autoRenewing ?? true,
      });
    }

    res.json({
      success: true,
      message: `Welcome + coupons + invoice resent to ${email} (${product.name}). Generated ${generatedCodes.length} coupon codes.`,
      couponCodes: generatedCodes,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to resend emails', error: String(error) });
  }
};

// Trigger daily activity report manually
export const triggerDailyActivityReport = async (_req: Request, res: Response): Promise<void> => {
  try {
    if (!emailService.isConfigured) {
      res.status(503).json({ message: 'No email provider configured. Set RESEND_API_KEY or SMTP credentials.' });
      return;
    }

    await triggerDailyReportManually();
    res.json({ success: true, message: 'Daily activity report sent' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send daily report', error: String(error) });
  }
};
