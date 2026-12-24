import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send agent inquiry - forwards buyer inquiries to agents
 */
export async function sendAgentInquiry(this: EmailTransport, params: {
  agentEmail: string;
  agentName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  message: string;
  propertyTitle?: string;
  propertyId?: string;
  location?: string;
  inquiryType: 'property' | 'general' | 'area_search';
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const inquiryConfig = await getActiveEmailConfig('agent-inquiry');
  if (inquiryConfig) {
    const safePropertyIdEnc = params.propertyId ? encodeURIComponent(params.propertyId) : '';
    const inquiryUrl = safePropertyIdEnc ? `${frontendUrl}/property/${safePropertyIdEnc}` : '';
    const variables: Record<string, string> = {
      agentName:       escapeHtml(params.agentName) || 'there',
      buyerName:       escapeHtml(params.buyerName),
      buyerEmail:      escapeHtml(params.buyerEmail),
      buyerPhone:      escapeHtml(params.buyerPhone) || '',
      propertyTitle:   escapeHtml(params.propertyTitle) || (params.inquiryType === 'general' ? 'General Inquiry' : params.inquiryType === 'area_search' ? 'Area Search Request' : ''),
      propertyAddress: escapeHtml(params.location) || '',
      inquiryMessage:  escapeHtml(params.message),
      inquiryUrl,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(inquiryConfig, variables);
    await this.sendEmail({ to: params.agentEmail, subject, html, category: inquiryConfig.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  // Sanitize all user inputs - critical for preventing XSS attacks
  const safeAgentName = escapeHtml(params.agentName);
  const safeBuyerName = escapeHtml(params.buyerName);
  const safeBuyerEmail = escapeHtml(params.buyerEmail);
  const safeBuyerPhone = escapeHtml(params.buyerPhone);
  const safeMessage = escapeHtml(params.message);
  const safePropertyTitle = escapeHtml(params.propertyTitle);
  const safeLocation = escapeHtml(params.location);
  const safePropertyId = params.propertyId ? encodeURIComponent(params.propertyId) : '';

  const inquiryTypeLabels: Record<string, string> = {
    property: 'Property Inquiry',
    general: 'General Inquiry',
    area_search: 'Area Search Request',
  };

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
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;" class="ec-card">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%); padding: 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 600;">📨 New ${inquiryTypeLabels[params.inquiryType]}</h1>
    </div>

    <div style="padding: 24px;">
      <p style="color: #374151; font-size: 14px; margin: 0 0 16px 0;" class="ec-text">
        Hi <strong>${safeAgentName}</strong>, you've received a new inquiry!
      </p>

      <!-- Buyer Info Card -->
      <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
        <div style="font-weight: 600; color: #374151; margin-bottom: 8px;">👤 From:</div>
        <div style="font-size: 16px; font-weight: 600; color: #1f2937;">${safeBuyerName}</div>
        <div style="font-size: 14px; color: #6b7280; margin-top: 4px;" class="ec-text-muted">
          📧 <a href="mailto:${safeBuyerEmail}" style="color: #7c3aed;">${safeBuyerEmail}</a>
        </div>
        ${safeBuyerPhone ? `<div style="font-size: 14px; color: #6b7280; margin-top: 4px;" class="ec-text-muted">📱 ${safeBuyerPhone}</div>` : ''}
      </div>

      ${safePropertyTitle ? `
      <!-- Property Card -->
      <div style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
        <div style="font-weight: 600; color: #374151; margin-bottom: 8px;">🏠 Property:</div>
        <div style="font-size: 14px; color: #1f2937;">${safePropertyTitle}</div>
        ${safeLocation ? `<div style="font-size: 12px; color: #6b7280; margin-top: 4px;" class="ec-text-muted">📍 ${safeLocation}</div>` : ''}
        ${safePropertyId ? `<a href="${frontendUrl}/property/${safePropertyId}" style="display: inline-block; margin-top: 8px; font-size: 12px; color: #7c3aed;">View Property →</a>` : ''}
      </div>
      ` : ''}

      ${safeLocation && !safePropertyTitle ? `
      <!-- Area Search Card -->
      <div style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
        <div style="font-weight: 600; color: #374151; margin-bottom: 8px;">📍 Area of Interest:</div>
        <div style="font-size: 14px; color: #1f2937;">${safeLocation}</div>
      </div>
      ` : ''}

      <!-- Message Card -->
      <div style="background: #faf5ff; border-left: 4px solid #7c3aed; padding: 16px; margin-bottom: 16px;">
        <div style="font-weight: 600; color: #374151; margin-bottom: 8px;">💬 Message:</div>
        <p style="color: #374151; font-size: 14px; margin: 0; line-height: 1.6; white-space: pre-wrap;" class="ec-text">${safeMessage}</p>
      </div>

      <!-- Reply CTA -->
      <a href="mailto:${safeBuyerEmail}?subject=Re: ${safePropertyTitle ? `Inquiry about ${safePropertyTitle}` : 'Your BalkanEstateᴬᴵ Inquiry'}"
         style="display: block; background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%); color: #ffffff; text-decoration: none; padding: 14px; border-radius: 8px; font-weight: 600; font-size: 14px; text-align: center;" class="ec-cta">
        Reply to ${safeBuyerName} →
      </a>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 16px; text-align: center; border-top: 1px solid #e5e7eb;" class="ec-footer">
      <p style="color: #6b7280; font-size: 11px; margin: 0 0 4px 0;" class="ec-text-muted">
        This inquiry was sent through BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>
      </p>
      <p style="color: #9ca3af; font-size: 11px; margin: 0;" class="ec-text-muted">
        © ${new Date().getFullYear()} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>
      </p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.agentEmail,
    subject: `📨 New inquiry from ${params.buyerName}${params.propertyTitle ? ` about ${params.propertyTitle}` : ''}`,
    html,
    text: `New inquiry from ${params.buyerName} (${params.buyerEmail}): ${params.message}`,
    category: 'inquiries',
  });
}
