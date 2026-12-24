import { escapeHtml, isValidEmail, sanitizeUrlForHtml } from '../../domain/emailHtml';
import { BRAND_COLORS } from '../../domain/emailTemplates';
import type { EmailTransport } from './emailTransport';

/**
 * Send license rejection notification email to agent
 */
export async function sendLicenseRejectionEmail(this: EmailTransport, params: {
  email: string;
  userName: string;
  licenseNumber: string;
  reason?: string;
}): Promise<void> {
  if (!params.email || !isValidEmail(params.email)) {
    throw new Error(`sendLicenseRejectionEmail: invalid recipient email "${params.email}"`);
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const safeUserName = escapeHtml(params.userName);
  const safeLicenseNumber = escapeHtml(params.licenseNumber);
  const safeReason = escapeHtml(params.reason);
  const currentYear = new Date().getFullYear();

  const reasonBlock = safeReason
    ? `
      <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px;" class="ec-highlight ec-text">
        <p style="color: #991b1b; font-size: 13px; font-weight: 600; margin: 0 0 4px 0;">Reason for rejection:</p>
        <p style="color: #b91c1c; font-size: 14px; margin: 0;">${safeReason}</p>
      </div>`
    : '';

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
    Your license verification was not approved. You can resubmit with correct details.
  </div>

  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);" class="ec-card">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 40px 24px; text-align: center;" class="ec-header">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; width: 80px; height: 80px; background: rgba(255,255,255,0.2); border-radius: 50%; line-height: 80px; font-size: 40px;">&#9888;</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">License Verification Update</h1>
      <p style="color: #fecaca; margin: 12px 0 0 0; font-size: 15px;">Your license was not approved</p>
    </div>

    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 17px; margin: 0 0 20px 0;" class="ec-text">
        Hi ${safeUserName},
      </p>

      <p style="color: #4b5563; font-size: 15px; line-height: 1.7; margin: 0 0 24px 0;" class="ec-text-muted">
        We have reviewed your license submission${safeLicenseNumber ? ` (<strong style="font-family: monospace;">${safeLicenseNumber}</strong>)` : ''} and unfortunately it could not be verified at this time.
      </p>

      ${reasonBlock}

      <p style="color: #4b5563; font-size: 15px; line-height: 1.7; margin: 0 0 24px 0;" class="ec-text-muted">
        Don't worry — you can resubmit your license with the correct details. Please ensure the license number and country match your official real estate license.
      </p>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 32px 0;">
        <a href="${sanitizeUrlForHtml(frontendUrl)}/profile" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, ${BRAND_COLORS.primary} 0%, ${BRAND_COLORS.primaryDark} 100%); color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 600;" class="ec-cta">
          Resubmit Your License
        </a>
      </div>

      <div style="background: #f0f9ff; border-radius: 8px; padding: 16px; margin-bottom: 24px;" class="ec-highlight ec-text">
        <p style="color: #1e40af; font-size: 13px; font-weight: 600; margin: 0 0 8px 0;">Tips for resubmission:</p>
        <ul style="color: #1e3a5f; font-size: 13px; line-height: 1.8; margin: 0; padding-left: 20px;">
          <li>Double-check that your license number is typed correctly</li>
          <li>Ensure the country matches where your license was issued</li>
          <li>Make sure your license is current and has not expired</li>
        </ul>
      </div>
    </div>

    <!-- Footer -->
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
    to: params.email,
    subject: 'License Verification Update — Action Required',
    html,
    text: `Hi ${params.userName},\n\nYour license submission${params.licenseNumber ? ` (${params.licenseNumber})` : ''} was not approved.${params.reason ? `\n\nReason: ${params.reason}` : ''}\n\nYou can resubmit your license with correct details at: ${frontendUrl}/profile\n\nTips:\n- Double-check your license number\n- Ensure the country matches your license\n- Make sure your license hasn't expired\n\nNeed help? Contact support@balkanestateai.com\n\n© ${currentYear} BalkanEstateᴬᴵ`,
    category: 'noreply',
  });
}
