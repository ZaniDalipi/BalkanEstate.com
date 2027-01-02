import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send subscription cancelled notification
 */
export async function sendSubscriptionCancelled(this: EmailTransport, email: string, userName: string, details: {
  planName: string;
  expiresAt: Date;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('subscription-cancelled');
  if (config) {
    const variables: Record<string, string> = {
      userName:  escapeHtml(userName) || 'there',
      planName:  escapeHtml(details.planName),
      endDate:   details.expiresAt.toLocaleDateString(),
      expiresAt: details.expiresAt.toLocaleDateString(),
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback: inline HTML
  const html = this.wrapEmailHtml(`
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff;" class="ec-card">
          <h1 style="color: #dc2626;" class="ec-text">Subscription Cancelled</h1>
          <p class="ec-text">Hi ${escapeHtml(userName)},</p>
          <p class="ec-text">We're sorry to see you go. Your <strong>${escapeHtml(details.planName)}</strong> subscription has been cancelled.</p>
          <p class="ec-text">You'll continue to have access to premium features until <strong>${details.expiresAt.toLocaleDateString()}</strong>.</p>
          <p class="ec-text">Changed your mind? You can resubscribe anytime to regain access to:</p>
          <ul class="ec-text">
            <li>Unlimited saved searches</li>
            <li>Priority property notifications</li>
            <li>Market insights and analytics</li>
            <li>Ad-free experience</li>
          </ul>
          <p style="margin-top: 20px;">
            <a href="${frontendUrl}/account" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;" class="ec-cta">Resubscribe</a>
          </p>
      </div>
    `);
  await this.sendEmail({
    to: email,
    subject: `Subscription cancelled - access until ${details.expiresAt.toLocaleDateString()}`,
    html,
    text: `Your ${details.planName} subscription has been cancelled. Access continues until ${details.expiresAt.toLocaleDateString()}.`,
  });
}

/**
 * Send subscription expired notification (when subscription has ended and user is downgraded)
 */
export async function sendSubscriptionExpired(this: EmailTransport, email: string, userName: string, planName: string): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('subscription-expired');
  if (config) {
    const variables: Record<string, string> = {
      userName:    escapeHtml(userName) || 'there',
      planName:    escapeHtml(planName),
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback: inline HTML
  const html = this.wrapEmailHtml(`
      <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 12px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);" class="ec-card">
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="width: 60px; height: 60px; background-color: #fef2f2; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;" class="ec-highlight">
            <span style="font-size: 28px;">⏳</span>
          </div>
          <h1 style="color: #dc2626; margin: 0 0 8px 0; font-size: 24px;" class="ec-text">Your Subscription Has Expired</h1>
        </div>

        <!-- Main Content -->
        <p style="color: #374151;" class="ec-text">Hi ${escapeHtml(userName)},</p>
        <p style="color: #374151;" class="ec-text">
          Your <strong>${escapeHtml(planName)}</strong> subscription has expired and your account has been downgraded to the free plan.
        </p>

        <!-- What you've lost -->
        <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 24px 0;" class="ec-highlight">
          <h3 style="color: #991b1b; margin: 0 0 12px 0; font-size: 16px;" class="ec-text">You no longer have access to:</h3>
          <ul style="color: #991b1b; margin: 0; padding-left: 20px; line-height: 1.8;" class="ec-text">
            <li>Increased listing limits</li>
            <li>Monthly promotion coupons</li>
            <li>Priority property notifications</li>
            <li>Market insights and analytics</li>
          </ul>
        </div>

        <!-- Resubscribe CTA -->
        <p style="color: #374151;" class="ec-text">Want to continue enjoying premium features? Resubscribe now to restore your access instantly.</p>

        <div style="text-align: center; margin: 28px 0;">
          <a href="${frontendUrl}/account" style="background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;" class="ec-cta">Resubscribe Now</a>
        </div>

        <!-- Footer -->
        <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 24px; text-align: center;" class="ec-border">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;" class="ec-text-muted">
            Questions? Contact us at <a href="mailto:support@balkanestateai.com" style="color: #2563eb;" class="ec-link">support@balkanestateai.com</a>
          </p>
        </div>
      </div>
    `);

  await this.sendEmail({
    to: email,
    subject: `Your ${escapeHtml(planName)} subscription has expired`,
    html,
    text: `Hi ${userName}, your ${planName} subscription has expired and your account has been downgraded to the free plan. Resubscribe at ${frontendUrl}/account to restore your premium access.`,
  });
}

/**
 * Send 5-hour-before-expiry warning email
 */
export async function sendSubscriptionExpiringSoon(this: EmailTransport, email: string, userName: string, planName: string, expiresAt: Date): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const expiryStr = expiresAt.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const config = await getActiveEmailConfig('subscription-expiring-soon');
  if (config) {
    const variables: Record<string, string> = {
      userName:    escapeHtml(userName) || 'there',
      planName:    escapeHtml(planName),
      expiresAt:   expiryStr,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback inline HTML
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    /* Light mode: black text for body content */
    .ec-card p, .ec-card li, .ec-card td, .ec-card h1, .ec-card h2, .ec-card h3,
    .ec-card span, .ec-card div, .ec-card ul, .ec-card ol, .ec-card strong,
    .ec-text, .ec-text-muted,
    .ec-footer p, .ec-footer span, .ec-footer div { color: #000000 !important; }
    .ec-footer a, .ec-card a { color: #000000 !important; }
    /* Preserve white text on colored header and CTA button */
    .ec-header, .ec-header h1, .ec-header p, .ec-header span, .ec-header div { color: #ffffff !important; }
    /* CTA text must outrank the .ec-card a rule (0-1-1), so the button selectors
       are qualified: .ec-cta alone (0-1-0) loses and a blue button renders black. */
    .ec-cta, .ec-cta a, .ec-cta center, .ec-cta *,
    .ec-card a.ec-cta, .ec-card .ec-cta a, .ec-card .ec-cta * { color: #ffffff !important; }
    @media (prefers-color-scheme: dark) {
      .ec-body { background-color: #111827 !important; }
      .ec-card { background-color: #1f2937 !important; }
      .ec-card p, .ec-card li, .ec-card td, .ec-card h1, .ec-card h2, .ec-card h3,
      .ec-card span, .ec-card div, .ec-card ul, .ec-card ol, .ec-card strong { color: #ffffff !important; }
      .ec-header, .ec-header h1, .ec-header p, .ec-header span { color: #ffffff !important; }
      .ec-text { color: #ffffff !important; }
      .ec-text-muted { color: #d1d5db !important; }
      .ec-footer { background-color: #111827 !important; border-color: #374151 !important; }
      .ec-footer p, .ec-footer a, .ec-footer span { color: #ffffff !important; }
      .ec-cta, .ec-cta a, .ec-cta center, .ec-cta *,
      .ec-card a.ec-cta, .ec-card .ec-cta a, .ec-card .ec-cta * { color: #ffffff !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f3f4f6;" class="ec-body">
  <div style="max-width:600px;margin:0 auto;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.05);" class="ec-card">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);padding:32px 24px;text-align:center;" class="ec-header">
      <div style="margin-bottom:12px;">
        <span style="display:inline-block;width:60px;height:60px;background:rgba(255,255,255,0.2);border-radius:50%;line-height:60px;font-size:28px;">⏰</span>
      </div>
      <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;">Your Subscription Expires Soon</h1>
      <p style="color:rgba(255,255,255,0.9);margin:8px 0 0 0;font-size:14px;">Act now to keep your premium access</p>
    </div>

    <!-- Body -->
    <div style="padding:28px 24px;" class="ec-text">
      <p style="font-size:16px;margin:0 0 16px 0;">Hi <strong>${escapeHtml(userName)}</strong>,</p>
      <p style="font-size:15px;line-height:1.7;margin:0 0 20px 0;">
        Your <strong>${escapeHtml(planName)}</strong> subscription is expiring in less than 5 hours — on <strong>${expiryStr}</strong>.
      </p>

      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:18px;margin:0 0 24px 0;">
        <p style="color:#92400e;font-weight:600;font-size:14px;margin:0 0 8px 0;">⚠️ After expiry you will lose access to:</p>
        <ul style="color:#78350f;font-size:14px;margin:0;padding-left:20px;line-height:1.9;">
          <li>Increased property listing limits</li>
          <li>Monthly promotion coupons</li>
          <li>AI messages &amp; market insights</li>
          <li>Priority property notifications</li>
        </ul>
      </div>

      <p style="font-size:15px;line-height:1.7;margin:0 0 24px 0;">
        Renew now to keep uninterrupted access to all your premium features.
      </p>

      <div style="text-align:center;margin:24px 0;">
        <!--[if !mso]><!-->
        <a href="${frontendUrl}/account"
           style="display:inline-block;background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:#ffffff;text-decoration:none;padding:16px 32px;border-radius:10px;font-weight:600;font-size:15px;box-shadow:0 4px 14px rgba(245,158,11,0.3);"
           class="ec-cta">
          Renew My Subscription →
        </a>
        <!--<![endif]-->
      </div>
    </div>

    <!-- Footer -->
    <div style="background:#f9fafb;padding:20px;text-align:center;border-top:1px solid #e5e7eb;" class="ec-footer">
      <p style="color:#6b7280;font-size:12px;margin:0 0 6px 0;" class="ec-text-muted">You received this because you have an active ${escapeHtml(planName)} subscription.</p>
      <p style="color:#6b7280;font-size:12px;margin:0;" class="ec-text-muted">Need help? <a href="mailto:support@balkanestateai.com" style="color:#2563eb;">support@balkanestateai.com</a></p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: email,
    subject: `⏰ Your ${escapeHtml(planName)} subscription expires in 5 hours`,
    html,
    text: `Hi ${userName}, your ${planName} subscription expires at ${expiryStr}. Renew now at ${frontendUrl}/account to keep your premium access.`,
  });
}
