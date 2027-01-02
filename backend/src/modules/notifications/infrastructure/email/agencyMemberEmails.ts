import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send email to agent when they successfully join an agency via coupon redemption
 */
export async function sendAgentJoinedAgencyEmail(this: EmailTransport, params: {
  agentEmail: string;
  agentName: string;
  agencyName: string;
  agencyId: string;
  subscriptionTier: string;
  listingsLimit: number;
  expiresAt: Date;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Sanitize user inputs
  const safeAgentName = escapeHtml(params.agentName);
  const safeAgencyName = escapeHtml(params.agencyName);

  const currentYear = new Date().getFullYear();
  const expiryDate = params.expiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // Try DB-driven template first
  const config = await getActiveEmailConfig('agent-joined-agency');
  if (config) {
    const variables: Record<string, string> = {
      agentName: safeAgentName,
      agencyName: safeAgencyName,
      agencyId: params.agencyId,
      subscriptionTier: escapeHtml(params.subscriptionTier),
      listingsLimit: String(params.listingsLimit),
      expiryDate,
      frontendUrl,
    };
    const { html: renderedHtml, subject: renderedSubject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({
      to: params.agentEmail,
      subject: renderedSubject,
      html: renderedHtml,
      text: `Hello ${params.agentName}! You've successfully joined ${params.agencyName} and your Pro subscription is now active.`,
      category: config.fromCategory as any,
    });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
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
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #1a1a2e; -webkit-font-smoothing: antialiased;" class="ec-body">
  <div style="display: none; max-height: 0; overflow: hidden;">
    Welcome to ${safeAgencyName}! Your Pro subscription is now active.
  </div>

  <div style="max-width: 600px; margin: 0 auto; background-color: #16213e; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);" class="ec-card">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.2); border-radius: 50%; line-height: 80px; font-size: 40px;">🎉</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Welcome to the Team!</h1>
      <p style="color: #d1fae5; margin: 12px 0 0 0; font-size: 16px;">You've successfully joined ${safeAgencyName}</p>
    </div>

    <div style="padding: 32px 24px;">
      <p style="color: #ffffff; font-size: 18px; margin: 0 0 24px 0;">
        Hello ${safeAgentName}! 👋
      </p>

      <p style="color: #e2e8f0; font-size: 15px; line-height: 1.7; margin: 0 0 24px 0;">
        Great news! You've successfully joined <strong style="color: #10b981;">${safeAgencyName}</strong> and your Pro subscription is now active.
        You're all set to start listing properties under your agency's brand!
      </p>

      <!-- Subscription Details -->
      <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%); border-radius: 12px; padding: 24px; margin-bottom: 24px; border: 1px solid #334155;">
        <h2 style="color: #ffffff; margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">🎯 Your Pro Subscription</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
              <span style="color: #94a3b8; font-size: 14px;">Plan</span>
            </td>
            <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
              <span style="color: #10b981; font-size: 14px; font-weight: 600;">Pro (Agency Agent)</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
              <span style="color: #94a3b8; font-size: 14px;">Listings Limit</span>
            </td>
            <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
              <span style="color: #ffffff; font-size: 14px; font-weight: 600;" class="ec-text">${params.listingsLimit} listings</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #334155;">
              <span style="color: #94a3b8; font-size: 14px;">Valid Until</span>
            </td>
            <td style="padding: 10px 0; border-bottom: 1px solid #334155; text-align: right;">
              <span style="color: #ffffff; font-size: 14px; font-weight: 600;" class="ec-text">${expiryDate}</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0;">
              <span style="color: #94a3b8; font-size: 14px;">Agency</span>
            </td>
            <td style="padding: 10px 0; text-align: right;">
              <span style="color: #f59e0b; font-size: 14px; font-weight: 600;">${safeAgencyName}</span>
            </td>
          </tr>
        </table>
      </div>

      <!-- What You Get -->
      <div style="background: #1e293b; border-radius: 8px; padding: 20px; margin-bottom: 24px; border-left: 4px solid #10b981;">
        <h3 style="color: #ffffff; font-size: 16px; font-weight: 600; margin: 0 0 12px 0;">✨ What's Included</h3>
        <ul style="color: #e2e8f0; font-size: 14px; margin: 0; padding-left: 20px; line-height: 1.8;">
          <li><strong style="color: #10b981;">Full Year</strong> of Pro features</li>
          <li><strong style="color: #10b981;">${params.listingsLimit} active listings</strong> under your name</li>
          <li><strong style="color: #10b981;">Agency branding</strong> on all your listings</li>
          <li><strong style="color: #10b981;">Access to promotion coupons</strong> from your agency</li>
          <li><strong style="color: #10b981;">Priority support</strong> from our team</li>
        </ul>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 28px 0;">
        <a href="${frontendUrl}/agencies/${escapeHtml(params.agencyId)}"
           style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 10px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);" class="ec-cta">
          View Your Agency →
        </a>
      </div>

      <p style="text-align: center; margin: 0;">
        <a href="${frontendUrl}/account" style="color: #94a3b8; font-size: 13px; text-decoration: none;">Go to your account →</a>
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #0f172a; padding: 20px; text-align: center; border-top: 1px solid #334155;" class="ec-footer">
      <p style="color: #94a3b8; font-size: 11px; margin: 0 0 4px 0;">
        ${safeAgencyName} · Pro Agent
      </p>
      <p style="color: #64748b; font-size: 11px; margin: 0;">
        © ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span> · Find your place in the Balkans
      </p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.agentEmail,
    subject: `🎉 Welcome to ${safeAgencyName}! Your Pro Subscription is Active`,
    html,
    text: `Hello ${params.agentName}!\n\nGreat news! You've successfully joined ${params.agencyName} and your Pro subscription is now active.\n\nYour Pro Subscription:\n- Plan: Pro (Agency Agent)\n- Listings Limit: ${params.listingsLimit} listings\n- Valid Until: ${expiryDate}\n- Agency: ${params.agencyName}\n\nWhat's Included:\n- Full Year of Pro features\n- ${params.listingsLimit} active listings under your name\n- Agency branding on all your listings\n- Access to promotion coupons from your agency\n- Priority support from our team\n\nView your agency: ${frontendUrl}/agencies/${params.agencyId}\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'alerts',
  });
}

/**
 * Send email to agency owner when a new agent joins via coupon redemption
 */
export async function sendAgencyNewMemberEmail(this: EmailTransport, params: {
  ownerEmail: string;
  ownerName: string;
  agencyName: string;
  agencyId: string;
  newAgentName: string;
  newAgentEmail: string;
  couponCode: string;
  totalAgents: number;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Sanitize user inputs
  const safeOwnerName = escapeHtml(params.ownerName);
  const safeAgencyName = escapeHtml(params.agencyName);
  const safeNewAgentName = escapeHtml(params.newAgentName);
  const safeNewAgentEmail = escapeHtml(params.newAgentEmail);
  const safeCouponCode = escapeHtml(params.couponCode);

  const currentYear = new Date().getFullYear();

  // Try DB-driven template first
  const config = await getActiveEmailConfig('agency-new-member');
  if (config) {
    const variables: Record<string, string> = {
      ownerName: safeOwnerName,
      agencyName: safeAgencyName,
      agencyId: params.agencyId,
      agentName: safeNewAgentName,
      agentEmail: safeNewAgentEmail,
      newAgentName: safeNewAgentName,
      newAgentEmail: safeNewAgentEmail,
      couponCode: safeCouponCode,
      totalAgents: String(params.totalAgents),
      frontendUrl,
    };
    const { html: renderedHtml, subject: renderedSubject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({
      to: params.ownerEmail,
      subject: renderedSubject,
      html: renderedHtml,
      text: `Hello ${params.ownerName}! A new agent (${params.newAgentName}) has joined your agency ${params.agencyName}.`,
      category: config.fromCategory as any,
    });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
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
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #1a1a2e; -webkit-font-smoothing: antialiased;" class="ec-body">
  <div style="display: none; max-height: 0; overflow: hidden;">
    New team member joined ${safeAgencyName}!
  </div>

  <div style="max-width: 600px; margin: 0 auto; background-color: #16213e; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);" class="ec-card">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 32px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 12px;">
        <span style="display: inline-block; width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 50%; line-height: 60px; font-size: 28px;">👥</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">New Team Member!</h1>
      <p style="color: #fef3c7; margin: 8px 0 0 0; font-size: 14px;">Someone just joined ${safeAgencyName}</p>
    </div>

    <div style="padding: 28px 24px;">
      <p style="color: #ffffff; font-size: 16px; margin: 0 0 20px 0;">
        Hello ${safeOwnerName}! 👋
      </p>

      <p style="color: #e2e8f0; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
        Great news! A new agent has joined your agency <strong style="color: #f59e0b;">${safeAgencyName}</strong> using one of your registration codes.
      </p>

      <!-- New Member Details -->
      <div style="background: #ffffff; border-radius: 12px; padding: 24px; margin-bottom: 24px; border: 1px solid #e5e7eb;">
        <h2 style="color: #1f2937; margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">🆕 New Team Member</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
              <span style="color: #6b7280; font-size: 14px;">Name</span>
            </td>
            <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
              <span style="color: #1f2937; font-size: 14px; font-weight: 600;" class="ec-text">${safeNewAgentName}</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
              <span style="color: #6b7280; font-size: 14px;">Email</span>
            </td>
            <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
              <a href="mailto:${safeNewAgentEmail}" style="color: #0891b2; font-size: 14px; font-weight: 600; text-decoration: none;">${safeNewAgentEmail}</a>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb;">
              <span style="color: #6b7280; font-size: 14px;">Code Used</span>
            </td>
            <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb; text-align: right;">
              <span style="display: inline-block; background: #fef3c7; padding: 4px 12px; border-radius: 4px; font-family: 'Courier New', monospace; font-weight: 600; font-size: 13px; color: #b45309; letter-spacing: 1px;">
                ${safeCouponCode}
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0;">
              <span style="color: #6b7280; font-size: 14px;">Team Size</span>
            </td>
            <td style="padding: 10px 0; text-align: right;">
              <span style="color: #1f2937; font-size: 14px; font-weight: 600;" class="ec-text">${params.totalAgents} agent${params.totalAgents > 1 ? 's' : ''}</span>
            </td>
          </tr>
        </table>
      </div>

      <!-- Info Box -->
      <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin-bottom: 24px; border-left: 4px solid #10b981;">
        <p style="color: #e2e8f0; font-size: 13px; margin: 0; line-height: 1.6;">
          <strong style="color: #10b981;">Note:</strong> The agent coupon has been marked as used and cannot be redeemed again.
          ${safeNewAgentName} now has a yearly Pro subscription under your agency.
        </p>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 28px 0;">
        <a href="${frontendUrl}/agencies/${escapeHtml(params.agencyId)}"
           style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 10px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.3);" class="ec-cta">
          View Agency Dashboard →
        </a>
      </div>

      <p style="text-align: center; margin: 0;">
        <a href="${frontendUrl}/agencies/${escapeHtml(params.agencyId)}/team" style="color: #94a3b8; font-size: 13px; text-decoration: none;">Manage your team →</a>
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #0f172a; padding: 20px; text-align: center; border-top: 1px solid #334155;" class="ec-footer">
      <p style="color: #94a3b8; font-size: 11px; margin: 0 0 4px 0;">
        ${safeAgencyName} · Enterprise Plan
      </p>
      <p style="color: #64748b; font-size: 11px; margin: 0;">
        © ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span> · Find your place in the Balkans
      </p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.ownerEmail,
    subject: `👥 New Team Member Joined ${safeAgencyName}!`,
    html,
    text: `Hello ${params.ownerName}!\n\nGreat news! A new agent has joined your agency ${params.agencyName}.\n\nNew Team Member:\n- Name: ${params.newAgentName}\n- Email: ${params.newAgentEmail}\n- Code Used: ${params.couponCode}\n- Team Size: ${params.totalAgents} agent(s)\n\nThe agent coupon has been marked as used and cannot be redeemed again.\n\nView your agency: ${frontendUrl}/agencies/${params.agencyId}\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'alerts',
  });
}
