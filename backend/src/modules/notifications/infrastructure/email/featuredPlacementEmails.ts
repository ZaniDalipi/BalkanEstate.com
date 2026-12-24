import { escapeHtml } from '../../domain/emailHtml';
import { BRAND_COLORS, getPromoTemplate } from '../../domain/emailTemplates';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

export async function sendWelcomeCoupon(this: EmailTransport, email: string, agencyName: string, couponCode: string, expiryDate: Date): Promise<void> {
  const expiryDateStr = expiryDate.toLocaleDateString();
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const daysUntilExpiry = Math.max(1, Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  // Try admin-editable template first
  const config = await getActiveEmailConfig('welcome-coupon');
  if (config) {
    const variables: Record<string, string> = {
      userName:    escapeHtml(agencyName),
      agencyName:  escapeHtml(agencyName),
      couponCode:  escapeHtml(couponCode),
      discount:    '20',
      validDays:   String(daysUntilExpiry),
      expiryDate:  expiryDateStr,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeAgencyName = escapeHtml(agencyName);
  const safeCouponCode = escapeHtml(couponCode);

  const html = getPromoTemplate({
    title: '1 Week FREE Featured Listing',
    subtitle: 'Welcome to BalkanEstateAI! Start showcasing your properties today.',
    greeting: `Hi ${safeAgencyName},`,
    bodyParagraphs: [
      'Thank you for joining BalkanEstateAI! To help you get started, we\'re giving you a special welcome gift.',
      `Use code <strong style="font-family: monospace; background: #f3f4f6; padding: 4px 8px; border-radius: 4px; color: ${BRAND_COLORS.primary};">${safeCouponCode}</strong> to get 1 week of featured listing absolutely free.`,
      `This offer is valid until ${expiryDateStr}. Don\'t miss out!`,
    ],
    ctaText: 'Claim Your Free Week',
    ctaUrl: `${frontendUrl}/dashboard/promotions?coupon=${encodeURIComponent(couponCode)}`,
    houseStyle: 'modern',
    badge: 'Welcome Gift',
  });

  await this.sendEmail({
    to: email,
    subject: `Welcome ${agencyName}! Claim Your FREE Featured Listing`,
    html,
    text: `Welcome ${agencyName}! Use coupon ${couponCode} for 1 week free featured listing. Valid until ${expiryDateStr}`,
  });
}

export async function sendExpiryReminder(this: EmailTransport, email: string, agencyName: string, expiryDate: Date, couponCode: string, discount: number): Promise<void> {
  const expiryDateStr = expiryDate.toLocaleDateString();
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('expiry-reminder');
  if (config) {
    const variables: Record<string, string> = {
      agencyName:  escapeHtml(agencyName),
      expiryDate:  expiryDateStr,
      couponCode:  escapeHtml(couponCode),
      discount:    String(discount),
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeAgencyName = escapeHtml(agencyName);
  const safeCouponCode = escapeHtml(couponCode);

  const html = getPromoTemplate({
    title: `${discount}% OFF Renewal`,
    subtitle: 'Your featured listing expires tomorrow - renew now and save!',
    greeting: `Hi ${safeAgencyName},`,
    bodyParagraphs: [
      `Your featured listing subscription expires on <strong>${expiryDateStr}</strong>.`,
      'Don\'t lose your featured placement: renew to keep your agency in front of buyers.',
      `Renew now with code <strong style="font-family: monospace; background: #f3f4f6; padding: 4px 8px; border-radius: 4px; color: ${BRAND_COLORS.primary};">${safeCouponCode}</strong> to get ${discount}% off your renewal.`,
    ],
    ctaText: `Renew & Save ${discount}%`,
    ctaUrl: `${frontendUrl}/dashboard/promotions?coupon=${encodeURIComponent(couponCode)}`,
    houseStyle: 'modern',
    badge: 'Expires Tomorrow',
    badgeColor: '#f59e0b',
  });

  await this.sendEmail({
    to: email,
    subject: `Your Featured Listing Expires Tomorrow - Save ${discount}%`,
    html,
    text: `Your listing expires ${expiryDateStr}. Use ${couponCode} for ${discount}% off renewal!`,
  });
}

export async function sendSubscriptionConfirmation(this: EmailTransport, email: string, agencyName: string, details: { interval: string; price: number; endDate: Date }): Promise<void> {
  const renewsDate = details.endDate.toLocaleDateString();
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('subscription-confirmation');
  if (config) {
    const variables: Record<string, string> = {
      userName:        escapeHtml(agencyName),
      agencyName:      escapeHtml(agencyName),
      planName:        escapeHtml(details.interval),
      interval:        escapeHtml(details.interval),
      price:           `€${details.price}`,
      billingPeriod:   escapeHtml(details.interval),
      nextBillingDate: renewsDate,
      renewsDate,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeAgencyName = escapeHtml(agencyName);
  const safeInterval = escapeHtml(details.interval);

  const html = getPromoTemplate({
    title: 'Featured Listing Activated!',
    subtitle: 'Your properties now have premium visibility',
    greeting: `Hi ${safeAgencyName},`,
    bodyParagraphs: [
      'Great news! Your featured listing subscription is now active.',
      `<strong>Plan:</strong> ${safeInterval}<br><strong>Price:</strong> €${details.price}<br><strong>Renews:</strong> ${renewsDate}`,
      'Your agency now has a featured badge and a place in the featured agencies showcase.',
    ],
    ctaText: 'View Your Dashboard',
    ctaUrl: `${frontendUrl}/dashboard`,
    houseStyle: 'modern',
    badge: 'Active',
    badgeColor: BRAND_COLORS.success,
  });

  await this.sendEmail({
    to: email,
    subject: `Your Featured Listing is Now Active!`,
    html,
    text: `Your subscription is active! Plan: ${details.interval}, Price: €${details.price}, Renews: ${renewsDate}`,
  });
}
