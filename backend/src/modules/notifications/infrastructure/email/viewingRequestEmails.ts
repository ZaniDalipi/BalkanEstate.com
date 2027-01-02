import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send viewing confirmation email to visitor
 */
export async function sendViewingConfirmation(this: EmailTransport, params: {
  visitorEmail: string;
  visitorName: string;
  propertyTitle: string;
  propertyAddress: string;
  date: string;
  timeSlot: string;
  sellerName: string;
  propertyId: string;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('viewing-confirmation');
  if (config) {
    const variables: Record<string, string> = {
      visitorName:     escapeHtml(params.visitorName),
      propertyTitle:   escapeHtml(params.propertyTitle),
      propertyAddress: escapeHtml(params.propertyAddress),
      date:            escapeHtml(params.date),
      timeSlot:        escapeHtml(params.timeSlot),
      sellerName:      escapeHtml(params.sellerName),
      propertyId:      params.propertyId,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: params.visitorEmail, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeName = escapeHtml(params.visitorName);
  const safeTitle = escapeHtml(params.propertyTitle);
  const safeAddress = escapeHtml(params.propertyAddress);
  const safeDate = escapeHtml(params.date);
  const safeTime = escapeHtml(params.timeSlot);
  const safeSellerName = escapeHtml(params.sellerName);
  const currentYear = new Date().getFullYear();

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
    Your viewing has been scheduled for ${safeDate} at ${safeTime}
  </div>
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <div style="background: linear-gradient(135deg, #0252CD 0%, #0369a1 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 60px; height: 60px; background: rgba(255,255,255,0.1); border-radius: 50%; line-height: 60px; font-size: 28px;">📅</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">Viewing Confirmed!</h1>
      <p style="color: #bfdbfe; margin: 8px 0 0 0; font-size: 14px;">Your property viewing has been scheduled</p>
    </div>
    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 16px; margin: 0 0 16px 0;" class="ec-text">
        Hello ${safeName},
      </p>
      <p style="color: #4b5563; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;" class="ec-text-muted">
        Your viewing request has been submitted. The property owner will review and confirm your appointment.
      </p>
      <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 24px; margin: 0 0 24px 0;" class="ec-highlight ec-text">
        <h2 style="color: #0369a1; font-size: 16px; margin: 0 0 16px 0;">Viewing Details</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 120px;">Property:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeTitle}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Address:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">${safeAddress}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Date:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Time:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeTime}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Contact:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">${safeSellerName}</td>
          </tr>
        </table>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${frontendUrl}/property/${escapeHtml(params.propertyId)}"
           style="display: inline-block; background: linear-gradient(135deg, #0252CD 0%, #0369a1 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 14px rgba(2, 82, 205, 0.3);" class="ec-cta">
          View Property
        </a>
      </div>
      <div style="background: #fef3c7; border-radius: 8px; padding: 16px; margin: 24px 0;">
        <p style="color: #92400e; font-size: 13px; margin: 0; line-height: 1.5;">
          <strong>Note:</strong> The property owner will confirm your viewing. You'll receive another email once confirmed. Please arrive on time and bring a valid ID.
        </p>
      </div>
    </div>
    <div style="background: #f9fafb; padding: 24px; text-align: center; border-top: 1px solid #e5e7eb;" class="ec-footer">
      <p style="color: #6b7280; font-size: 12px; margin: 0 0 8px 0;" class="ec-text-muted">
        Need help? Contact us at <a href="mailto:support@balkanestateai.com" style="color: #0252CD; text-decoration: none;" class="ec-link">support@balkanestateai.com</a>
      </p>
      <p style="color: #9ca3af; font-size: 11px; margin: 0;" class="ec-text-muted">
        &copy; ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>
      </p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.visitorEmail,
    subject: `📅 Viewing Scheduled: ${params.propertyTitle} on ${params.date}`,
    html,
    text: `Hello ${params.visitorName},\n\nYour viewing has been scheduled!\n\nProperty: ${params.propertyTitle}\nAddress: ${params.propertyAddress}\nDate: ${params.date}\nTime: ${params.timeSlot}\nContact: ${params.sellerName}\n\nThe property owner will confirm your viewing.\n\nView property: ${frontendUrl}/property/${params.propertyId}\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'inquiries',
  });
}

/**
 * Send viewing notification email to seller/agent
 */
export async function sendViewingNotification(this: EmailTransport, params: {
  sellerEmail: string;
  sellerName: string;
  visitorName: string;
  visitorEmail: string;
  visitorPhone?: string;
  visitorMessage?: string;
  propertyTitle: string;
  propertyAddress: string;
  date: string;
  timeSlot: string;
  propertyId: string;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('viewing-notification');
  if (config) {
    const safePhone = escapeHtml(params.visitorPhone);
    const safeMsg   = escapeHtml(params.visitorMessage);
    const visitorPhoneRow = safePhone
      ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Phone:</td><td style="padding:8px 0;color:#111827;font-size:14px;"><a href="tel:${safePhone}" style="color:#0252CD;text-decoration:none;" class="ec-link">${safePhone}</a></td></tr>`
      : '';
    const visitorMessageRow = safeMsg
      ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;vertical-align:top;">Message:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-style:italic;">"${safeMsg}"</td></tr>`
      : '';
    const variables: Record<string, string> = {
      sellerName:        escapeHtml(params.sellerName),
      visitorName:       escapeHtml(params.visitorName),
      visitorEmail:      escapeHtml(params.visitorEmail),
      visitorPhoneRow,
      visitorMessageRow,
      propertyTitle:     escapeHtml(params.propertyTitle),
      propertyAddress:   escapeHtml(params.propertyAddress),
      date:              escapeHtml(params.date),
      timeSlot:          escapeHtml(params.timeSlot),
      propertyId:        params.propertyId,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: params.sellerEmail, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeSellerName = escapeHtml(params.sellerName);
  const safeVisitorName = escapeHtml(params.visitorName);
  const safeVisitorEmail = escapeHtml(params.visitorEmail);
  const safeVisitorPhone = escapeHtml(params.visitorPhone);
  const safeVisitorMessage = escapeHtml(params.visitorMessage);
  const safeTitle = escapeHtml(params.propertyTitle);
  const safeAddress = escapeHtml(params.propertyAddress);
  const safeDate = escapeHtml(params.date);
  const safeTime = escapeHtml(params.timeSlot);
  const currentYear = new Date().getFullYear();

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
    New viewing request from ${safeVisitorName} for ${safeDate} at ${safeTime}
  </div>
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 60px; height: 60px; background: rgba(255,255,255,0.15); border-radius: 50%; line-height: 60px; font-size: 28px;">🏠</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">New Viewing Request!</h1>
      <p style="color: #fef3c7; margin: 8px 0 0 0; font-size: 14px;">${safeTitle}</p>
    </div>
    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 16px; margin: 0 0 16px 0;" class="ec-text">
        Hello ${safeSellerName},
      </p>
      <p style="color: #4b5563; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;" class="ec-text-muted">
        Someone wants to view your property. Here are the details:
      </p>
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 24px; margin: 0 0 24px 0;" class="ec-highlight ec-text">
        <h2 style="color: #92400e; font-size: 16px; margin: 0 0 16px 0;">Viewing Details</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 120px;">Property:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeTitle}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Address:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">${safeAddress}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Date:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeDate} at ${safeTime}</td>
          </tr>
        </table>
      </div>
      <div style="background: #f3f4f6; border-radius: 12px; padding: 24px; margin: 0 0 24px 0;">
        <h2 style="color: #374151; font-size: 16px; margin: 0 0 16px 0;">Visitor Info</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 120px;">Name:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeVisitorName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Email:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">
              <a href="mailto:${safeVisitorEmail}" style="color: #0252CD; text-decoration: none;" class="ec-link">${safeVisitorEmail}</a>
            </td>
          </tr>
          ${safeVisitorPhone ? `<tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Phone:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">
              <a href="tel:${safeVisitorPhone}" style="color: #0252CD; text-decoration: none;" class="ec-link">${safeVisitorPhone}</a>
            </td>
          </tr>` : ''}
          ${safeVisitorMessage ? `<tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px; vertical-align: top;">Message:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-style: italic;">"${safeVisitorMessage}"</td>
          </tr>` : ''}
        </table>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${frontendUrl}/account/viewings"
           style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3); margin-right: 8px;" class="ec-cta">
          Manage Viewing Requests
        </a>
      </div>
      <div style="text-align: center; margin: 12px 0 0 0;">
        <a href="${frontendUrl}/property/${escapeHtml(params.propertyId)}"
           style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.3);" class="ec-cta">
          View Property Listing
        </a>
      </div>
      <div style="background: #ecfdf5; border-radius: 8px; padding: 16px; margin: 24px 0;">
        <p style="color: #065f46; font-size: 13px; margin: 0; line-height: 1.5;">
          <strong>Action Required:</strong> Please review this viewing request in your account dashboard. You can approve or decline the request, and the visitor will be notified by email.
        </p>
      </div>
    </div>
    <div style="background: #f9fafb; padding: 24px; text-align: center; border-top: 1px solid #e5e7eb;" class="ec-footer">
      <p style="color: #9ca3af; font-size: 11px; margin: 0;" class="ec-text-muted">
        &copy; ${currentYear} BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>
      </p>
    </div>
  </div>
</body>
</html>`;

  await this.sendEmail({
    to: params.sellerEmail,
    subject: `🏠 New Viewing Request from ${params.visitorName} - ${params.date} at ${params.timeSlot}`,
    html,
    text: `Hello ${params.sellerName},\n\nNew viewing request!\n\nProperty: ${params.propertyTitle}\nDate: ${params.date} at ${params.timeSlot}\n\nVisitor: ${params.visitorName}\nEmail: ${params.visitorEmail}${params.visitorPhone ? `\nPhone: ${params.visitorPhone}` : ''}${params.visitorMessage ? `\nMessage: "${params.visitorMessage}"` : ''}\n\nManage viewings: ${frontendUrl}/account/viewings\nView listing: ${frontendUrl}/property/${params.propertyId}\n\nAction Required: Please approve or decline this viewing request in your account dashboard.\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'inquiries',
  });
}
