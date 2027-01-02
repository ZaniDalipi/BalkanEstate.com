import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';
import { sanitizeUrlForHtml } from '../../domain/emailHtml';

/**
 * Send subscription renewal reminder (for non-auto-renewing subscriptions)
 */
export async function sendSubscriptionRenewalReminder(this: EmailTransport, email: string, userName: string, expiryDate: Date, planName: string): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('subscription-renewal-reminder');
  if (config) {
    const daysUntil = Math.max(0, Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    const variables: Record<string, string> = {
      userName:      escapeHtml(userName) || 'there',
      planName:      escapeHtml(planName),
      daysUntil:     String(daysUntil),
      renewalDate:   expiryDate.toLocaleDateString(),
      amount:        '',
      expiryDate:    expiryDate.toLocaleDateString(),
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback: inline HTML
  const html = this.wrapEmailHtml(`
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff;" class="ec-card">
          <h1 style="color: #2563eb;" class="ec-text">Subscription Expiring Soon</h1>
          <p class="ec-text">Hi ${escapeHtml(userName)},</p>
          <p class="ec-text">Your <strong>${escapeHtml(planName)}</strong> subscription will expire on <strong>${expiryDate.toLocaleDateString()}</strong>.</p>
          <p class="ec-text">Don't lose access to your premium features! Renew your subscription to continue enjoying:</p>
          <ul class="ec-text">
            <li>Unlimited saved searches</li>
            <li>Priority property notifications</li>
            <li>Market insights and analytics</li>
            <li>Ad-free experience</li>
          </ul>
          <p style="margin-top: 20px;">
            <a href="${frontendUrl}/account" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;" class="ec-cta">Renew Subscription</a>
          </p>
          <p style="color: #666; font-size: 12px; margin-top: 30px;" class="ec-text-muted">
            If you have any questions, please contact our support team.
          </p>
      </div>
    `);
  await this.sendEmail({
    to: email,
    subject: `Your ${planName} subscription expires soon`,
    html,
    text: `Hi ${userName}, your ${planName} subscription expires on ${expiryDate.toLocaleDateString()}. Renew at ${frontendUrl}/account`,
  });
}

/**
 * Send auto-renewal reminder (7 days before renewal for auto-renewing subscriptions)
 */
export async function sendAutoRenewalReminder(this: EmailTransport, email: string, userName: string, renewalDate: Date, planName: string): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const formattedDate = renewalDate.toLocaleDateString();

  // Try admin-editable template first
  const config = await getActiveEmailConfig('auto-renewal-reminder');
  if (config) {
    const variables: Record<string, string> = {
      userName:    escapeHtml(userName) || 'there',
      planName:    escapeHtml(planName),
      renewalDate: formattedDate,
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
              <div style="width: 60px; height: 60px; background-color: #eff6ff; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;" class="ec-highlight">
                <span style="font-size: 28px;">🔔</span>
              </div>
              <h1 style="color: #1e40af; margin: 0 0 8px 0; font-size: 24px;" class="ec-text">Subscription Renewal Notice</h1>
              <p style="color: #6b7280; margin: 0; font-size: 14px;" class="ec-text-muted">7 days until your renewal</p>
            </div>

            <!-- Main Content -->
            <p style="color: #374151;" class="ec-text">Hi ${escapeHtml(userName)},</p>
            <p style="color: #374151;" class="ec-text">
              This is a friendly reminder that your <strong>${escapeHtml(planName)}</strong> subscription will automatically renew on <strong>${formattedDate}</strong>.
            </p>

            <!-- Info Box -->
            <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 24px 0;" class="ec-highlight">
              <h3 style="color: #1e40af; margin: 0 0 12px 0; font-size: 16px;" class="ec-text">What happens next?</h3>
              <ul style="color: #1e3a8a; margin: 0; padding-left: 20px; line-height: 1.8;" class="ec-text">
                <li>Your payment method will be charged on ${formattedDate}</li>
                <li>Your subscription will continue uninterrupted</li>
                <li>You'll receive an invoice/receipt via email</li>
              </ul>
            </div>

            <!-- Don't want to renew? -->
            <div style="background-color: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 16px; margin: 24px 0;" class="ec-highlight">
              <p style="color: #92400e; margin: 0; font-size: 14px;" class="ec-text">
                <strong>Don't want to renew?</strong> You can cancel your subscription anytime from your account settings. Your access will continue until the end of the current billing period.
              </p>
            </div>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 28px 0;">
              <a href="${frontendUrl}/account" style="background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;" class="ec-cta">Manage Subscription</a>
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
    subject: `Upcoming renewal: Your ${planName} subscription renews on ${formattedDate}`,
    html,
    text: `Hi ${userName}, your ${planName} subscription will automatically renew on ${formattedDate}. If you don't want to renew, you can cancel from your account settings at ${frontendUrl}/account. Your access will continue until the end of your current billing period.`,
  });
}

export async function sendRenewalReminderEmail(this: EmailTransport, params: {
  email: string;
  userName: string;
  planName: string;
  gracePeriodEndDate: Date;
  renewalUrl: string;
}): Promise<void> {
  const graceEndStr = params.gracePeriodEndDate.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
  const currentYear = new Date().getFullYear();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333; line-height: 1.6; margin: 0; padding: 0; background: #f9fafb; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .card { background: white; padding: 32px; border-radius: 12px; border: 1px solid #e5e7eb; }
    .header { text-align: center; margin-bottom: 24px; }
    .icon { font-size: 48px; margin-bottom: 12px; }
    h2 { color: #1f2937; margin: 0 0 8px; font-size: 24px; }
    .subtitle { color: #6b7280; font-size: 16px; margin: 0; }
    .highlight { background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .highlight p { margin: 0; color: #92400e; font-weight: 500; }
    .cta-button { display: block; width: fit-content; margin: 24px auto; background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px; text-align: center; }
    .footer { color: #9ca3af; font-size: 12px; text-align: center; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <div class="icon">🔄</div>
        <h2>Your Subscription Needs Renewal</h2>
        <p class="subtitle">Hi ${escapeHtml(params.userName)}, your ${escapeHtml(params.planName)} plan has expired</p>
      </div>

      <p>Because you have <strong>Auto-Renewal enabled</strong>, we're giving you a 7-day grace period to complete your renewal and keep all your benefits uninterrupted.</p>

      <div class="highlight">
        <p>⏰ Grace period ends: <strong>${graceEndStr}</strong></p>
      </div>

      <p>During the grace period your subscription remains fully active. Complete your renewal before it ends to avoid any interruption to your service.</p>

      <a href="${sanitizeUrlForHtml(params.renewalUrl)}" class="cta-button">Renew My Subscription</a>

      <p style="color: #6b7280; font-size: 14px; text-align: center;">
        If you no longer wish to continue, you can turn off auto-renewal in your account settings.
      </p>
    </div>
    <div class="footer">
      <p>© ${currentYear} BalkanEstateAI · <a href="${sanitizeUrlForHtml(params.renewalUrl)}" style="color: #9ca3af;">Manage Subscription</a></p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.email,
    subject: `Action Required: Renew your ${escapeHtml(params.planName)} subscription`,
    html,
    category: 'noreply',
  });
}
