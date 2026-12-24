import { escapeHtml, isValidEmail } from '../../domain/emailHtml';
import { buildCouponCodesHtml, getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

export async function sendProSubscriptionWelcomeEmail(this: EmailTransport, params: {
  email: string;
  userName: string;
  planName: string;
  listingsLimit: number;
  promotionCoupons: {
    total: number;
    highlighted: number;
    premium: number;
    featured: number;
  };
  aiInsightsLimit: number;
  aiMessagesLimit: number;
  savedSearchesLimit: number;
  billingPeriod: 'monthly' | 'yearly';
  expiresAt: Date;
  couponCodes?: Array<{ tier: 'highlight' | 'premium' | 'featured'; code: string }>;
}): Promise<void> {
  if (!params.email || !isValidEmail(params.email)) {
    throw new Error(`sendProSubscriptionWelcomeEmail: invalid recipient email "${params.email}"`);
  }
  if (!params.expiresAt || !(params.expiresAt instanceof Date)) {
    throw new Error('sendProSubscriptionWelcomeEmail: expiresAt must be a valid Date');
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const formatLimit = (n: number) => (n === -1 || n === undefined ? 'Unlimited' : String(n));
  const expiryStr = params.expiresAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const currentYear = new Date().getFullYear();

  const breakdownParts = [
    params.promotionCoupons.highlighted > 0 ? `${params.promotionCoupons.highlighted} Highlighted` : '',
    params.promotionCoupons.premium > 0 ? `${params.promotionCoupons.premium} Premium` : '',
    params.promotionCoupons.featured > 0 ? `${params.promotionCoupons.featured} Featured` : '',
  ].filter(Boolean);
  const couponBreakdown = breakdownParts.join(' + ') || `${params.promotionCoupons.total} coupons`;
  const couponCodesHtml = buildCouponCodesHtml(params.couponCodes ?? []);

  // Try admin-editable template first
  const config = await getActiveEmailConfig('pro-subscription-welcome');
  if (config) {
    const variables: Record<string, string> = {
      userName:           escapeHtml(params.userName) || 'there',
      planName:           escapeHtml(params.planName),
      listingsLimit:      String(params.listingsLimit),
      // The listing allowance resets monthly on every plan, yearly ones included
      billingPeriodLabel: 'month',
      totalCoupons:       String(params.promotionCoupons.total),
      couponBreakdown,
      aiMessagesLabel:    formatLimit(params.aiMessagesLimit),
      aiInsightsLabel:    formatLimit(params.aiInsightsLimit),
      expiresAt:          expiryStr,
      couponCodesList:    couponCodesHtml,
      frontendUrl,
    };
    const { html: cfgHtml, subject: cfgSubject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: params.email, subject: cfgSubject, html: cfgHtml, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML ──
  const safeUserName = escapeHtml(params.userName);
  const safePlanName = escapeHtml(params.planName);

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    /* Light mode: black text for body content (only block elements; span/strong inherit from parent) */
    .ec-card p, .ec-card li, .ec-card td, .ec-card h1, .ec-card h2, .ec-card h3,
    .ec-card ul, .ec-card ol,
    .ec-text, .ec-text-muted,
    .ec-footer p, .ec-footer span, .ec-footer div,
    .ec-stat-card div,
    .ec-highlight p, .ec-highlight li, .ec-highlight h3,
    .ec-highlight ul, .ec-highlight td { color: #000000 !important; }
    .ec-footer a, .ec-card a { color: #000000 !important; }
    /* Preserve white text on colored header and CTA button */
    .ec-header, .ec-header h1, .ec-header p, .ec-header span, .ec-header div { color: #ffffff !important; }
    /* CTA text must outrank the .ec-card a rule (0-1-1), so the button selectors
       are qualified: .ec-cta alone (0-1-0) loses and a blue button renders black. */
    .ec-cta, .ec-cta a, .ec-cta center, .ec-cta *,
    .ec-card a.ec-cta, .ec-card .ec-cta a, .ec-card .ec-cta * { color: #ffffff !important; }
    /* Dark mode (device preference): white text */
    @media (prefers-color-scheme: dark) {
      .ec-body { background-color: #111827 !important; color: #ffffff !important; }
      .ec-card { background-color: #1f2937 !important; color: #ffffff !important; }
      .ec-card p, .ec-card li, .ec-card td, .ec-card h1, .ec-card h2, .ec-card h3,
      .ec-card span, .ec-card div, .ec-card ul, .ec-card ol, .ec-card strong { color: #ffffff !important; }
      .ec-header, .ec-header h1, .ec-header p, .ec-header span { color: #ffffff !important; }
      .ec-header { background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%) !important; }
      .ec-text { color: #ffffff !important; }
      .ec-text-muted { color: #ffffff !important; }
      .ec-footer { background-color: #111827 !important; border-color: #374151 !important; color: #ffffff !important; }
      .ec-footer p, .ec-footer a, .ec-footer span, .ec-footer div { color: #ffffff !important; }
      .ec-link { color: #60a5fa !important; }
      .ec-card a { color: #60a5fa !important; }
      .ec-cta, .ec-cta a, .ec-cta center, .ec-cta *,
      .ec-card a.ec-cta, .ec-card .ec-cta a, .ec-card .ec-cta * { color: #ffffff !important; }
      .ec-border { border-color: #374151 !important; }
      .ec-stat-card { background-color: #374151 !important; }
      .ec-stat-card div, .ec-stat-card span { color: #ffffff !important; }
      .ec-highlight { background-color: #374151 !important; border-color: #4b5563 !important; }
      .ec-highlight p, .ec-highlight li, .ec-highlight h3, .ec-highlight span, .ec-highlight ul,
      .ec-highlight div, .ec-highlight td, .ec-highlight strong { color: #ffffff !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6; -webkit-font-smoothing: antialiased;" class="ec-body">
  <div style="display: none; max-height: 0; overflow: hidden;">
    Welcome to ${safePlanName}! Here's everything you get with your new subscription.
  </div>

  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.2); border-radius: 50%; line-height: 80px; font-size: 40px;">🎉</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Welcome to ${safePlanName}!</h1>
      <p style="color: #fef3c7; margin: 12px 0 0 0; font-size: 15px;">Your subscription is now active</p>
    </div>

    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 17px; margin: 0 0 20px 0;" class="ec-text">
        Hi ${safeUserName}! 👋
      </p>

      <p style="color: #4b5563; font-size: 15px; line-height: 1.7; margin: 0 0 28px 0;" class="ec-text-muted">
        Thank you for subscribing to <strong>${safePlanName}</strong>. Your account is now fully activated and you have access to all Pro features. Here's a summary of everything included in your plan.
      </p>

      <!-- Plan Benefits -->
      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
        <h2 style="color: #ffffff; margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">🚀 Your Plan Benefits</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08);">
              <span style="display: inline-block; width: 28px; height: 28px; background: #059669; border-radius: 50%; text-align: center; line-height: 28px; font-size: 14px; color: white; vertical-align: middle;">✓</span>
              <span style="color: #e2e8f0; font-size: 14px; margin-left: 12px; vertical-align: middle;">
                <strong style="color: #fbbf24;">${params.listingsLimit}</strong> active listings per month
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08);">
              <span style="display: inline-block; width: 28px; height: 28px; background: #059669; border-radius: 50%; text-align: center; line-height: 28px; font-size: 14px; color: white; vertical-align: middle;">✓</span>
              <span style="color: #e2e8f0; font-size: 14px; margin-left: 12px; vertical-align: middle;">
                <strong style="color: #fbbf24;">${params.promotionCoupons.total} promotion coupons/month</strong> — ${couponBreakdown}
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08);">
              <span style="display: inline-block; width: 28px; height: 28px; background: #059669; border-radius: 50%; text-align: center; line-height: 28px; font-size: 14px; color: white; vertical-align: middle;">✓</span>
              <span style="color: #e2e8f0; font-size: 14px; margin-left: 12px; vertical-align: middle;">
                <strong style="color: #fbbf24;">${formatLimit(params.aiMessagesLimit)} AI messages</strong> — intelligent property assistant
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08);">
              <span style="display: inline-block; width: 28px; height: 28px; background: #059669; border-radius: 50%; text-align: center; line-height: 28px; font-size: 14px; color: white; vertical-align: middle;">✓</span>
              <span style="color: #e2e8f0; font-size: 14px; margin-left: 12px; vertical-align: middle;">
                <strong style="color: #fbbf24;">${formatLimit(params.aiInsightsLimit)} market insights/month</strong> — smart analytics
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08);">
              <span style="display: inline-block; width: 28px; height: 28px; background: #059669; border-radius: 50%; text-align: center; line-height: 28px; font-size: 14px; color: white; vertical-align: middle;">✓</span>
              <span style="color: #e2e8f0; font-size: 14px; margin-left: 12px; vertical-align: middle;">
                <strong style="color: #fbbf24;">${formatLimit(params.savedSearchesLimit)} saved searches</strong> — track the market
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0;">
              <span style="display: inline-block; width: 28px; height: 28px; background: #059669; border-radius: 50%; text-align: center; line-height: 28px; font-size: 14px; color: white; vertical-align: middle;">✓</span>
              <span style="color: #e2e8f0; font-size: 14px; margin-left: 12px; vertical-align: middle;">
                <strong style="color: #fbbf24;">Unlimited</strong> auto-generate image descriptions
              </span>
            </td>
          </tr>
        </table>
      </div>

      <!-- Promotion Coupons -->
      <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-radius: 10px; padding: 20px; margin-bottom: 24px; border: 2px solid #f59e0b;" class="ec-highlight ec-text">
        <p style="color: #92400e; font-size: 14px; font-weight: 600; margin: 0 0 10px 0;">🎟️ Your first ${params.promotionCoupons.total} promotion coupons are ready! (${couponBreakdown})</p>
        ${params.couponCodes && params.couponCodes.length > 0 ? `
        <div style="margin-bottom: 10px;">
          ${params.couponCodes.map(c => {
            const label = c.tier === 'highlight' ? '✨ Highlighted' : c.tier === 'premium' ? '💎 Premium' : '🔥 Featured';
            const bg = c.tier === 'highlight' ? '#059669' : c.tier === 'premium' ? '#7c3aed' : '#dc2626';
            return `<div style="display: flex; align-items: center; margin-bottom: 6px;">
              <span style="background:${bg}; color:#fff; border-radius:4px; padding:2px 8px; font-size:11px; font-weight:600; margin-right:8px; white-space:nowrap;">${label}</span>
              <code style="background:#fff; border:1px solid #f59e0b; border-radius:4px; padding:4px 10px; font-size:13px; font-weight:700; letter-spacing:1px; color:#92400e;">${escapeHtml(c.code)}</code>
            </div>`;
          }).join('')}
        </div>
        ` : ''}
        <p style="color: #78350f; font-size: 12px; margin: 0; line-height: 1.5;">
          Copy a code and paste it when promoting a listing to use it for free.
          New coupons refresh at the start of each month.
        </p>
      </div>

      <!-- Subscription Details -->
      <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin-bottom: 28px; border: 1px solid #e2e8f0;">
        <p style="color: #64748b; font-size: 13px; margin: 0;"><strong>Plan:</strong> ${safePlanName}</p>
        <p style="color: #64748b; font-size: 13px; margin: 6px 0 0 0;"><strong>Active until:</strong> ${expiryStr}</p>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 28px 0;">
        <a href="${frontendUrl}/sell"
           style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 10px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.3);" class="ec-cta">
          Post Your First Listing →
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="background: #0f172a; padding: 20px; text-align: center; border-top: 1px solid #334155;" class="ec-footer">
      <p style="color: #64748b; font-size: 12px; margin: 0 0 8px 0;">
        &copy; ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span> • All rights reserved
      </p>
      <p style="color: #475569; font-size: 11px; margin: 0;">
        If you have any questions, contact us at <a href="mailto:support@balkanestateai.com" style="color: #f59e0b;">support@balkanestateai.com</a>
      </p>
    </div>
  </div>
</body>
</html>`;

  const codesText = (params.couponCodes ?? []).length > 0
    ? `\nYour coupon codes:\n${(params.couponCodes ?? []).map(c => `- ${c.tier.toUpperCase()}: ${c.code}`).join('\n')}\n`
    : '';
  await this.sendEmail({
    to: params.email,
    subject: `🎉 Welcome to ${params.planName} — Your Benefits Are Ready!`,
    html,
    text: `Hi ${params.userName},\n\nWelcome to ${params.planName}! Your subscription is now active.\n\n- ${params.listingsLimit} listings per month\n- ${params.promotionCoupons.total} promotion coupons/month (${couponBreakdown})\n- ${formatLimit(params.aiMessagesLimit)} AI messages\n- ${formatLimit(params.aiInsightsLimit)} insights/month\n- Unlimited saved searches\n${codesText}\nActive until: ${expiryStr}\nStart posting: ${frontendUrl}/sell\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'alerts',
  });
}
