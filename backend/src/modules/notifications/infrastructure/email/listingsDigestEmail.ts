import { emailLogger } from '../../../../infrastructure/logging/logger';
import { escapeHtml, sanitizeUrlForHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send new listings digest (multiple properties)
 */
export async function sendNewListingsDigest(this: EmailTransport, params: {
  recipientEmail: string;
  recipientName: string;
  searchName: string;
  properties: Array<{
    id: string;
    title: string;
    address: string;
    city: string;
    price: number;
    beds: number;
    baths: number;
    sqft: number;
    imageUrl?: string;
  }>;
  frequency: 'instant' | 'daily' | 'weekly';
}): Promise<void> {
  // Check if user has opted out of property alerts
  const { token: unsubscribeToken, canSend } = await this.getUnsubscribeInfo(params.recipientEmail, 'propertyAlerts');
  if (!canSend) {
    emailLogger.info(`📧 Skipping listings digest to ${params.recipientEmail} - user unsubscribed`);
    return;
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const frequencyLabel = params.frequency === 'daily' ? 'Daily' : params.frequency === 'weekly' ? 'Weekly' : '';

  // Sanitize user inputs
  const safeRecipientName = escapeHtml(params.recipientName);
  const safeSearchName = escapeHtml(params.searchName);

  const propertyCards = params.properties.slice(0, 5).map(p => {
    const safeTitle = escapeHtml(p.title);
    const safeCity = escapeHtml(p.city);
    const safeImageUrl = sanitizeUrlForHtml(p.imageUrl);
    return `
      <div style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; margin-bottom: 12px;">
        <div style="display: flex;">
          ${safeImageUrl ? `<img src="${safeImageUrl}" alt="${safeTitle}" style="width: 100px; height: 80px; object-fit: cover;">` : '<div style="width: 100px; height: 80px; background: #e5e7eb;"></div>'}
          <div style="padding: 10px; flex: 1;">
            <div style="font-weight: 600; color: #374151; font-size: 13px; margin-bottom: 2px;">${safeTitle}</div>
            <div style="font-size: 11px; color: #6b7280; margin-bottom: 4px;" class="ec-text-muted">${safeCity}</div>
            <div style="font-size: 14px; font-weight: 700; color: #059669;">€${p.price.toLocaleString()}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Try DB-driven template first
  const config = await getActiveEmailConfig('new-listings-digest');
  if (config) {
    const variables: Record<string, string> = {
      recipientName: escapeHtml(params.recipientName),
      searchName: escapeHtml(params.searchName),
      propertyCount: String(params.properties.length),
      frequencyLabel,
      propertyCards,
      frontendUrl,
    };
    const { html: renderedHtml, subject: renderedSubject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({
      to: params.recipientEmail,
      subject: renderedSubject,
      html: renderedHtml,
      text: `${params.properties.length} new properties match your saved search "${params.searchName}"`,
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
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6;" class="ec-body">
  <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 600;">🏠 ${params.properties.length} New Properties!</h1>
      <p style="color: #d1fae5; margin: 8px 0 0 0; font-size: 13px;">${frequencyLabel} update for "${safeSearchName}"</p>
    </div>

    <div style="padding: 24px;">
      <p style="color: #374151; font-size: 14px; margin: 0 0 16px 0;" class="ec-text">
        Hi <strong>${safeRecipientName}</strong>, we found ${params.properties.length} new properties matching your search!
      </p>

      <!-- Property Cards -->
      ${propertyCards}

      ${params.properties.length > 5 ? `<p style="color: #6b7280; font-size: 13px; text-align: center; margin: 12px 0;" class="ec-text-muted">+${params.properties.length - 5} more properties</p>` : ''}

      <!-- CTA -->
      <a href="${frontendUrl}/search"
         style="display: block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px; border-radius: 8px; font-weight: 600; font-size: 14px; text-align: center;" class="ec-cta">
        View All Properties →
      </a>
    </div>

    ${this.generateEmailFooter(unsubscribeToken, 'propertyAlerts', `You're receiving this because you have alerts enabled for "${safeSearchName}"`)}
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.recipientEmail,
    subject: `🏠 ${params.properties.length} new properties match "${params.searchName}"`,
    html,
    text: `${params.properties.length} new properties match your saved search "${params.searchName}"`,
    category: 'alerts',
  });
}
