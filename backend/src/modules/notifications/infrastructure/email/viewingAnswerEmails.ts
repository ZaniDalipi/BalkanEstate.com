import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send viewing approved email to visitor
 */
export async function sendViewingApproved(this: EmailTransport, params: {
  visitorEmail: string;
  visitorName: string;
  propertyTitle: string;
  propertyAddress: string;
  date: string;
  timeSlot: string;
  sellerName: string;
  sellerPhone?: string;
  propertyId: string;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('viewing-approved');
  if (config) {
    const safePhone = escapeHtml(params.sellerPhone);
    const sellerPhoneHtml = safePhone
      ? ` &mdash; <a href="tel:${safePhone}" style="color:#0252CD;text-decoration:none;" class="ec-link">${safePhone}</a>`
      : '';
    const variables: Record<string, string> = {
      visitorName:     escapeHtml(params.visitorName),
      propertyTitle:   escapeHtml(params.propertyTitle),
      propertyAddress: escapeHtml(params.propertyAddress),
      date:            escapeHtml(params.date),
      timeSlot:        escapeHtml(params.timeSlot),
      sellerName:      escapeHtml(params.sellerName),
      sellerPhoneHtml,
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
  const safeSellerPhone = escapeHtml(params.sellerPhone);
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
    Great news! Your viewing has been confirmed for ${safeDate} at ${safeTime}
  </div>
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 60px; height: 60px; background: rgba(255,255,255,0.15); border-radius: 50%; line-height: 60px; font-size: 28px;">&#10003;</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">Viewing Confirmed!</h1>
      <p style="color: #d1fae5; margin: 8px 0 0 0; font-size: 14px;">The property owner has approved your visit</p>
    </div>
    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 16px; margin: 0 0 16px 0;" class="ec-text">
        Hello ${safeName},
      </p>
      <p style="color: #4b5563; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;" class="ec-text-muted">
        Great news! Your viewing request has been <strong style="color: #059669;">approved</strong>. You're all set to visit the property.
      </p>
      <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 24px; margin: 0 0 24px 0;">
        <h2 style="color: #065f46; font-size: 16px; margin: 0 0 16px 0;">Confirmed Viewing Details</h2>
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
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">${safeSellerName}${safeSellerPhone ? ` &mdash; <a href="tel:${safeSellerPhone}" style="color: #0252CD; text-decoration: none;" class="ec-link">${safeSellerPhone}</a>` : ''}</td>
          </tr>
        </table>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${frontendUrl}/property/${escapeHtml(params.propertyId)}"
           style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);" class="ec-cta">
          View Property Details
        </a>
      </div>
      <div style="background: #fef3c7; border-radius: 8px; padding: 16px; margin: 24px 0;">
        <p style="color: #92400e; font-size: 13px; margin: 0; line-height: 1.5;">
          <strong>Reminder:</strong> Please arrive on time and bring a valid ID. If you need to cancel, please let the owner know in advance.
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
    subject: `✅ Viewing Confirmed: ${params.propertyTitle} on ${params.date}`,
    html,
    text: `Hello ${params.visitorName},\n\nGreat news! Your viewing has been confirmed!\n\nProperty: ${params.propertyTitle}\nAddress: ${params.propertyAddress}\nDate: ${params.date}\nTime: ${params.timeSlot}\nContact: ${params.sellerName}${params.sellerPhone ? ` — ${params.sellerPhone}` : ''}\n\nPlease arrive on time and bring a valid ID.\n\nView property: ${frontendUrl}/property/${params.propertyId}\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'inquiries',
  });
}

/**
 * Send viewing rejected/declined email to visitor
 */
export async function sendViewingRejected(this: EmailTransport, params: {
  visitorEmail: string;
  visitorName: string;
  propertyTitle: string;
  propertyAddress: string;
  date: string;
  timeSlot: string;
  sellerName: string;
  cancelReason?: string;
  propertyId: string;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('viewing-rejected');
  if (config) {
    const safeReason = escapeHtml(params.cancelReason);
    const cancelReasonRow = safeReason
      ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;vertical-align:top;">Reason:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-style:italic;">"${safeReason}"</td></tr>`
      : '';
    const variables: Record<string, string> = {
      visitorName:     escapeHtml(params.visitorName),
      propertyTitle:   escapeHtml(params.propertyTitle),
      propertyAddress: escapeHtml(params.propertyAddress),
      date:            escapeHtml(params.date),
      timeSlot:        escapeHtml(params.timeSlot),
      cancelReasonRow,
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: params.visitorEmail, subject, html, category: config.fromCategory as any });
    return;
  }

  // ── Fallback: inline HTML (used if template is missing or disabled) ──
  const safeName = escapeHtml(params.visitorName);
  const safeTitle = escapeHtml(params.propertyTitle);
  const safeDate = escapeHtml(params.date);
  const safeTime = escapeHtml(params.timeSlot);
  const safeCancelReason = escapeHtml(params.cancelReason);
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
    Unfortunately, your viewing for ${safeDate} at ${safeTime} could not be confirmed
  </div>
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <div style="background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 60px; height: 60px; background: rgba(255,255,255,0.15); border-radius: 50%; line-height: 60px; font-size: 28px;">📋</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">Viewing Update</h1>
      <p style="color: #d1d5db; margin: 8px 0 0 0; font-size: 14px;">Your viewing request status has changed</p>
    </div>
    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 16px; margin: 0 0 16px 0;" class="ec-text">
        Hello ${safeName},
      </p>
      <p style="color: #4b5563; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;" class="ec-text-muted">
        Unfortunately, the property owner was unable to confirm your viewing request for the selected date and time. We apologize for any inconvenience.
      </p>
      <div style="background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; margin: 0 0 24px 0;">
        <h2 style="color: #374151; font-size: 16px; margin: 0 0 16px 0;">Request Details</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 120px;">Property:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${safeTitle}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Requested:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px;">${safeDate} at ${safeTime}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Status:</td>
            <td style="padding: 8px 0; color: #dc2626; font-size: 14px; font-weight: 600;">Declined</td>
          </tr>
          ${safeCancelReason ? `<tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px; vertical-align: top;">Reason:</td>
            <td style="padding: 8px 0; color: #111827; font-size: 14px; font-style: italic;">"${safeCancelReason}"</td>
          </tr>` : ''}
        </table>
      </div>
      <div style="background: #eff6ff; border-radius: 8px; padding: 16px; margin: 0 0 24px 0;">
        <p style="color: #1e40af; font-size: 13px; margin: 0; line-height: 1.5;">
          <strong>What to do next:</strong> You can try scheduling a different date or time for this property, or browse other similar properties in the area.
        </p>
      </div>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${frontendUrl}/property/${escapeHtml(params.propertyId)}"
           style="display: inline-block; background: linear-gradient(135deg, #0252CD 0%, #0369a1 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 14px rgba(2, 82, 205, 0.3);" class="ec-cta">
          Try Another Time
        </a>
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
    subject: `Viewing Update: ${params.propertyTitle}`,
    html,
    text: `Hello ${params.visitorName},\n\nUnfortunately, the property owner was unable to confirm your viewing request.\n\nProperty: ${params.propertyTitle}\nRequested: ${params.date} at ${params.timeSlot}\nStatus: Declined${params.cancelReason ? `\nReason: "${params.cancelReason}"` : ''}\n\nYou can try scheduling a different date or time.\n\nView property: ${frontendUrl}/property/${params.propertyId}\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'inquiries',
  });
}
