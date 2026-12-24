import { emailLogger } from '../../../../infrastructure/logging/logger';
import { escapeHtml, sanitizeUrlForHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { NewMessageParams } from '../../domain/emailData';
import type { EmailTransport } from './emailTransport';

/**
 * Send enhanced new message notification with property details
 */
export async function sendNewMessageNotification(this: EmailTransport, params: NewMessageParams): Promise<void> {
  // Check if user has opted out of message notifications
  const { token: unsubscribeToken, canSend } = await this.getUnsubscribeInfo(params.recipientEmail, 'messages');
  if (!canSend) {
    emailLogger.info(`📧 Skipping message notification to ${params.recipientEmail} - user unsubscribed`);
    return;
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const msgConfig = await getActiveEmailConfig('new-message');
  if (msgConfig) {
    const variables: Record<string, string> = {
      recipientName:   escapeHtml(params.recipientName) || 'there',
      senderName:      escapeHtml(params.senderName),
      messagePreview:  escapeHtml(params.messagePreview),
      propertyTitle:   escapeHtml(params.propertyTitle),
      propertyAddress: escapeHtml(params.propertyAddress),
      conversationUrl: sanitizeUrlForHtml(params.conversationUrl),
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(msgConfig, variables);
    await this.sendEmail({ to: params.recipientEmail, subject, html, category: msgConfig.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  // Sanitize all user inputs
  const safeSenderName = escapeHtml(params.senderName);
  const safeMessagePreview = escapeHtml(params.messagePreview);
  const safePropertyTitle = escapeHtml(params.propertyTitle);
  const safePropertyAddress = escapeHtml(params.propertyAddress);
  const safePropertyCity = escapeHtml(params.propertyCity);
  const safeSenderAvatarUrl = sanitizeUrlForHtml(params.senderAvatarUrl);
  const safePropertyImageUrl = sanitizeUrlForHtml(params.propertyImageUrl);
  const safeConversationUrl = sanitizeUrlForHtml(params.conversationUrl);
  const senderInitial = params.senderName ? escapeHtml(params.senderName.charAt(0).toUpperCase()) : '?';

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
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6;" class="ec-body">
  <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #0252CD 0%, #0369a1 100%); padding: 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 600;">💬 New Message</h1>
    </div>

    <div style="padding: 24px;">
      <!-- Sender Info -->
      <div style="display: flex; align-items: center; margin-bottom: 16px;">
        ${safeSenderAvatarUrl
          ? `<img src="${safeSenderAvatarUrl}" alt="${safeSenderName}" style="width: 48px; height: 48px; border-radius: 50%; margin-right: 12px; object-fit: cover;">`
          : `<div style="width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(135deg, #0252CD 0%, #0369a1 100%); margin-right: 12px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 600; font-size: 18px;">${senderInitial}</div>`
        }
        <div>
          <div style="font-weight: 600; color: #374151; font-size: 16px;">${safeSenderName}</div>
          <div style="font-size: 12px; color: #6b7280;" class="ec-text-muted">sent you a message</div>
        </div>
      </div>

      <!-- Message Preview -->
      <div style="background: #f3f4f6; border-radius: 12px; padding: 16px; margin-bottom: 16px;">
        <p style="color: #374151; font-size: 14px; margin: 0; line-height: 1.5;" class="ec-text">"${safeMessagePreview}"</p>
      </div>

      ${safePropertyTitle ? `
      <!-- Property Card -->
      <div style="border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; margin-bottom: 16px;">
        ${safePropertyImageUrl ? `<img src="${safePropertyImageUrl}" alt="${safePropertyTitle}" style="width: 100%; height: 120px; object-fit: cover;">` : ''}
        <div style="padding: 12px;">
          <div style="font-weight: 600; color: #374151; font-size: 14px;">${safePropertyTitle}</div>
          <div style="font-size: 12px; color: #6b7280;" class="ec-text-muted">${safePropertyAddress}${safePropertyCity ? `, ${safePropertyCity}` : ''}</div>
        </div>
      </div>
      ` : ''}

      <!-- CTA -->
      <a href="${safeConversationUrl}"
         style="display: block; background: linear-gradient(135deg, #0252CD 0%, #0369a1 100%); color: #ffffff; text-decoration: none; padding: 14px; border-radius: 8px; font-weight: 600; font-size: 14px; text-align: center;" class="ec-cta">
        Reply to Message →
      </a>
    </div>

    ${this.generateEmailFooter(unsubscribeToken, 'messages', "You received this message through BalkanEstateAI.")}
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.recipientEmail,
    subject: `💬 New message from ${params.senderName}${params.propertyTitle ? ` about ${params.propertyTitle}` : ''}`,
    html,
    text: `New message from ${params.senderName}: "${params.messagePreview}"`,
    category: 'inquiries',
  });
}

export async function sendListingRequestEmail(this: EmailTransport, params: {
  userEmail: string;
  userName: string;
  userRole: string;
  message: string;
  currentPlan: string;
  currentListingLimit: number;
  pricePerMonth?: number;
}): Promise<void> {
  const supportEmail = this.fromEmails?.inquiries || 'inquiries@balkanestateai.com';
  const currentYear = new Date().getFullYear();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb; }
    .card { background: white; padding: 24px; border-radius: 8px; margin: 16px 0; border: 1px solid #e5e7eb; }
    .header { color: #3b82f6; padding: 12px 0; margin-bottom: 16px; border-bottom: 2px solid #e5e7eb; }
    .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f0f0f0; }
    .info-row strong { color: #374151; }
    .info-row span { color: #6b7280; text-align: right; }
    .message-box { background: #f3f4f6; padding: 12px; border-left: 4px solid #3b82f6; border-radius: 4px; margin: 12px 0; }
    .user-message { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; border-radius: 4px; margin: 16px 0; }
    .user-message strong { color: #b45309; display: block; margin-bottom: 8px; }
    .user-message p { color: #92400e; margin: 0; }
    .footer { color: #6b7280; font-size: 12px; text-align: center; margin-top: 24px; padding-top: 12px; border-top: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <h2 class="header">📊 New Listing Limit Request</h2>

      <div class="info-row">
        <strong>User Name:</strong>
        <span>${escapeHtml(params.userName)}</span>
      </div>

      <div class="info-row">
        <strong>Email:</strong>
        <span>${escapeHtml(params.userEmail)}</span>
      </div>

      <div class="info-row">
        <strong>Role:</strong>
        <span>${escapeHtml(params.userRole)}</span>
      </div>

      <div class="info-row">
        <strong>Current Plan:</strong>
        <span>${escapeHtml(params.currentPlan)}</span>
      </div>

      <div class="info-row">
        <strong>Current Listing Limit:</strong>
        <span>${params.currentListingLimit} listings/month</span>
      </div>

      <div class="info-row">
        <strong>Price Per Listing:</strong>
        <span>€0.50</span>
      </div>

      ${params.message ? `
      <div class="user-message">
        <strong>💬 User's Request:</strong>
        <p>${escapeHtml(params.message).replace(/\n/g, '<br>')}</p>
      </div>
      ` : ''}

      <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 14px; margin: 0;">
          This user has requested an increase in their monthly listing limit. Review their request and adjust the limit in the admin panel if appropriate. Once processed, contact them to confirm the change.
        </p>
      </div>
    </div>

    <div class="footer">
      <p style="margin: 0;">© ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span></p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: supportEmail,
    subject: `Listing Limit Request from ${escapeHtml(params.userName)}`,
    html,
    category: 'inquiries',
  });
}
