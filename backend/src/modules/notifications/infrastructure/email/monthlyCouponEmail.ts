import { emailLogger } from '../../../../infrastructure/logging/logger';
import { escapeHtml, isValidEmail } from '../../domain/emailHtml';
import { buildCouponCodesHtml, getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send monthly coupon notification email
 */
export async function sendMonthlyCouponEmail(this: EmailTransport, params: {
  email: string;
  userName: string;
  planName: string;
  totalCoupons: number;
  newCoupons: number;
  rolledOver: number;
  breakdown: {
    highlighted: number;
    premium: number;
    featured: number;
  };
  isAgency?: boolean;
  agencyName?: string;
  isAgentNotification?: boolean;
  couponCodes?: Array<{ tier: 'highlight' | 'premium' | 'featured'; code: string }>;
}): Promise<void> {
  if (!params.email || !isValidEmail(params.email)) {
    throw new Error(`sendMonthlyCouponEmail: invalid recipient email "${params.email}"`);
  }
  if (typeof params.totalCoupons !== 'number' || params.totalCoupons < 0) {
    throw new Error('sendMonthlyCouponEmail: totalCoupons must be a non-negative number');
  }
  const breakdown = params.breakdown ?? { highlighted: 0, premium: 0, featured: 0 };
  const computedTotal = breakdown.highlighted + breakdown.premium + breakdown.featured;
  // newCoupons should equal the tier sum; warn if mismatched but don't reject
  if (params.newCoupons !== computedTotal) {
    emailLogger.warn(`sendMonthlyCouponEmail: newCoupons (${params.newCoupons}) ≠ breakdown sum (${computedTotal}) for ${params.email}`);
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const currentMonth = monthNames[new Date().getMonth()];
  const currentYear = new Date().getFullYear();

  const couponCodesHtml = buildCouponCodesHtml(params.couponCodes ?? []);

  // Try admin-editable template first
  const configKey = params.isAgency ? 'agency-monthly-coupon' : 'monthly-coupon';
  const config = await getActiveEmailConfig(configKey);

  if (config) {
    const isAgentText = params.isAgentNotification
      ? `Great news! Your agency <strong>${escapeHtml(params.agencyName)}</strong> has received its fresh promotion coupons for <strong>${currentMonth}</strong>. These are shared across your team.`
      : params.isAgency
        ? `<strong>${escapeHtml(params.agencyName)}</strong>'s Enterprise plan has been refreshed with <strong>${params.newCoupons} new promotion coupons</strong> for <strong>${currentMonth}</strong>. Coordinate with your team to get maximum visibility.`
        : `Your <strong>${escapeHtml(params.planName)}</strong> subscription has been refreshed with <strong>${params.newCoupons} new promotion coupons</strong> for <strong>${currentMonth}</strong>.`;

    const variables: Record<string, string> = {
      userName:           escapeHtml(params.userName) || 'there',
      planName:           escapeHtml(params.planName) || 'Pro',
      agencyName:         escapeHtml(params.agencyName) || '',
      currentMonth,
      totalCoupons:       String(params.totalCoupons),
      newCoupons:         String(params.newCoupons),
      rolledOver:         String(params.rolledOver),
      highlightedCoupons: String(breakdown.highlighted),
      premiumCoupons:     String(breakdown.premium),
      featuredCoupons:    String(breakdown.featured),
      isAgentText,
      couponCodesList:    couponCodesHtml,
      frontendUrl,
    };

    let { html, subject } = await renderEmailWithSiteSettings(config, variables);

    // Safety net: if the DB template is missing {{couponCodesList}} and there
    // are codes to show, inject them just before the body closing tag.
    if (couponCodesHtml && !html.includes(couponCodesHtml)) {
      html = html.replace(
        '</div>\n</body>',
        `<div style="padding:0 24px 24px;">${couponCodesHtml}</div>\n</div>\n</body>`,
      );
    }

    await this.sendEmail({ to: params.email, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeUserName = escapeHtml(params.userName);
  const safePlanName = escapeHtml(params.planName);
  const safeAgencyName = escapeHtml(params.agencyName);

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
    Your ${currentMonth} promotion coupons are ready! ${params.totalCoupons} coupons available.
  </div>

  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 32px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 12px;">
        <span style="display: inline-block; width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 50%; line-height: 60px; font-size: 28px;">🎟️</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">${currentMonth} Coupons Ready!</h1>
      <p style="color: #fef3c7; margin: 8px 0 0 0; font-size: 14px;">Your monthly promotion coupons have arrived</p>
    </div>

    <div style="padding: 28px 24px;">
      <p style="color: #374151; font-size: 16px; margin: 0 0 20px 0;" class="ec-text">
        Hey ${safeUserName}! 👋
      </p>

      <p style="color: #4b5563; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;" class="ec-text-muted">
        ${params.isAgentNotification
          ? `Great news! Your agency <strong>${safeAgencyName}</strong> has received fresh promotion coupons for ${currentMonth}. These are shared across your team.`
          : `Your <strong>${safePlanName}</strong> subscription includes fresh promotion coupons for ${currentMonth}. Time to boost your listings!`
        }
      </p>

      <!-- Coupon Summary Card -->
      <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-radius: 12px; padding: 20px; margin-bottom: 24px; border: 2px solid #f59e0b;" class="ec-highlight ec-text">
        <div style="text-align: center; margin-bottom: 16px;">
          <div style="font-size: 48px; font-weight: 700; color: #111827;">${params.totalCoupons}</div>
          <div style="font-size: 14px; color: #111827; font-weight: 600;">Total Coupons Available</div>
        </div>

        ${params.rolledOver > 0 ? `
        <div style="background: #ffffff; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
          <div style="display: table; width: 100%;">
            <div style="display: table-cell; text-align: center; width: 50%; border-right: 1px solid #f59e0b;">
              <div style="font-size: 20px; font-weight: 700; color: #111827;">+${params.newCoupons}</div>
              <div style="font-size: 11px; color: #374151;">New This Month</div>
            </div>
            <div style="display: table-cell; text-align: center; width: 50%;">
              <div style="font-size: 20px; font-weight: 700; color: #111827;">+${params.rolledOver}</div>
              <div style="font-size: 11px; color: #374151;">Rolled Over</div>
            </div>
          </div>
        </div>
        ` : ''}

        <!-- Coupon Breakdown -->
        <div style="background: #ffffff; border-radius: 8px; padding: 12px;">
          <div style="font-size: 12px; color: #111827; font-weight: 600; margin-bottom: 8px; text-align: center;">Coupon Breakdown:</div>
          <div style="display: table; width: 100%;">
            <div style="display: table-cell; text-align: center; ${params.breakdown.highlighted > 0 ? '' : 'opacity: 0.5;'}">
              <div style="font-size: 18px; font-weight: 700; color: #047857;">${params.breakdown.highlighted}</div>
              <div style="font-size: 10px; color: #1f2937;">Highlighted</div>
            </div>
            <div style="display: table-cell; text-align: center; ${params.breakdown.premium > 0 ? '' : 'opacity: 0.5;'}">
              <div style="font-size: 18px; font-weight: 700; color: #6d28d9;">${params.breakdown.premium}</div>
              <div style="font-size: 10px; color: #1f2937;">Premium</div>
            </div>
            ${params.breakdown.featured > 0 ? `
            <div style="display: table-cell; text-align: center;">
              <div style="font-size: 18px; font-weight: 700; color: #b91c1c;">${params.breakdown.featured}</div>
              <div style="font-size: 10px; color: #1f2937;">Featured</div>
            </div>
            ` : ''}
          </div>
        </div>
      </div>

      <!-- Coupon Codes -->
      ${params.couponCodes && params.couponCodes.length > 0 ? `
      <div style="background: #f0fdf4; border-radius: 8px; padding: 16px; margin-bottom: 20px; border: 1px solid #86efac;" class="ec-highlight ec-text">
        <p style="color: #166534; font-size: 13px; font-weight: 600; margin: 0 0 10px 0;">🎫 Your coupon codes — copy and use when promoting a listing:</p>
        ${params.couponCodes.map(c => {
          const label = c.tier === 'highlight' ? '✨ Highlighted' : c.tier === 'premium' ? '💎 Premium' : '🔥 Featured';
          const bg = c.tier === 'highlight' ? '#059669' : c.tier === 'premium' ? '#7c3aed' : '#dc2626';
          return `<div style="display:flex; align-items:center; margin-bottom:6px;">
            <span style="background:${bg}; color:#fff; border-radius:4px; padding:2px 8px; font-size:11px; font-weight:600; margin-right:8px; white-space:nowrap;">${label}</span>
            <code style="background:#fff; border:1px solid #86efac; border-radius:4px; padding:4px 10px; font-size:13px; font-weight:700; letter-spacing:1px; color:#166534;">${escapeHtml(c.code)}</code>
          </div>`;
        }).join('')}
      </div>
      ` : ''}

      <!-- Info Box -->
      <div style="background: #eff6ff; border-radius: 8px; padding: 16px; margin-bottom: 24px; border-left: 4px solid #3b82f6;">
        <p style="color: #1e40af; font-size: 13px; margin: 0; line-height: 1.5;">
          <strong>💡 Pro Tip:</strong> Use your promotion coupons to boost listings that aren't getting enough views.
          Promoted listings are placed above standard listings in search.
        </p>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 28px 0;">
        <a href="${frontendUrl}/promotions"
           style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 10px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.4);" class="ec-cta">
          Use My Coupons →
        </a>
      </div>

      <p style="text-align: center; margin: 0;">
        <a href="${frontendUrl}/my-listings" style="color: #6b7280; font-size: 13px; text-decoration: none;">View my listings →</a>
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;" class="ec-footer">
      <p style="color: #6b7280; font-size: 11px; margin: 0 0 4px 0;" class="ec-text-muted">
        ${params.isAgency ? `${safeAgencyName} · Enterprise Plan` : `${safePlanName} Subscription`}
      </p>
      <p style="color: #9ca3af; font-size: 11px; margin: 0;" class="ec-text-muted">
        © ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span> · Find your place in the Balkans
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
    subject: `🎟️ Your ${currentMonth} Promotion Coupons Are Ready! (${params.totalCoupons} available)`,
    html,
    text: `Hey ${params.userName}!\n\nYour ${currentMonth} promotion coupons are ready!\n\nTotal: ${params.totalCoupons} (${params.newCoupons} new + ${params.rolledOver} rolled over)\n\nBreakdown:\n- Highlighted: ${breakdown.highlighted}\n- Premium: ${breakdown.premium}\n- Featured: ${breakdown.featured}\n${codesText}\nUse coupons to boost listings and get up to 5× more views.\n${frontendUrl}/promotions\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'alerts',
  });
}
