import { emailLogger } from '../../../../infrastructure/logging/logger';
import { escapeHtml, sanitizeUrlForHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send price change alert for a property that matches a saved search
 * Similar to sendPriceDropAlert but includes the saved search context
 */
export async function sendSavedSearchPriceDropAlert(this: EmailTransport, params: {
  recipientEmail: string;
  recipientName: string;
  searchName: string;
  property: {
    id: string;
    title: string;
    address: string;
    city: string;
    previousPrice: number;
    newPrice: number;
    percentageDrop: number;
    isPriceIncrease?: boolean;
    beds: number;
    baths: number;
    sqft: number;
    imageUrl?: string;
  };
}): Promise<void> {
  // Check if user has opted out of price drop alerts
  const { token: unsubscribeToken, canSend } = await this.getUnsubscribeInfo(params.recipientEmail, 'priceDrops');
  if (!canSend) {
    emailLogger.info(`📧 Skipping saved search price change alert to ${params.recipientEmail} - user unsubscribed`);
    return;
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const isIncrease = !!params.property.isPriceIncrease;
  const priceDiff = Math.abs(params.property.previousPrice - params.property.newPrice);

  // Sanitize inputs
  const safeRecipientName = escapeHtml(params.recipientName);
  const safeSearchName = escapeHtml(params.searchName);
  const safeTitle = escapeHtml(params.property.title);
  const safeAddress = escapeHtml(params.property.address);
  const safeCity = escapeHtml(params.property.city);
  const safePropertyId = encodeURIComponent(params.property.id);
  const safeImageUrl = sanitizeUrlForHtml(params.property.imageUrl);

  // Dynamic content based on direction
  const headerGradient = isIncrease
    ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
    : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
  const badgeText = isIncrease
    ? `📈 ${params.property.percentageDrop}% UP`
    : `🔥 ${params.property.percentageDrop}% OFF`;
  const headlineText = isIncrease ? 'Price Just Increased' : 'Price Just Dropped!';
  const subHeadline = isIncrease
    ? `Up by €${priceDiff.toLocaleString()}`
    : `Save €${priceDiff.toLocaleString()}`;
  const subHeadlineColor = isIncrease ? '#fde68a' : '#fecaca';
  const introText = isIncrease
    ? `Heads up, <strong>${safeRecipientName}</strong>! A property matching your saved search just went up in price:`
    : `Great news, <strong>${safeRecipientName}</strong>! A property matching your saved search just became more affordable:`;
  const priceBoxBg = isIncrease
    ? 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)'
    : 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)';
  const nowColor = isIncrease ? '#d97706' : '#059669';
  const arrowColor = isIncrease ? '#f59e0b' : '#ef4444';
  const urgencyBg = isIncrease ? '#fef3c7' : '#fffbeb';
  const urgencyColor = isIncrease ? '#92400e' : '#92400e';
  const urgencyText = isIncrease
    ? '⚠️ <strong>Act now before the price rises further.</strong>'
    : '⚡ <strong>Price drops attract buyers fast.</strong> Don\'t miss this opportunity!';
  const ctaText = isIncrease
    ? `View Property - Now €${params.property.newPrice.toLocaleString()} →`
    : `Claim This Deal - Save €${priceDiff.toLocaleString()} →`;
  const ctaShadow = isIncrease
    ? '0 4px 14px rgba(245, 158, 11, 0.4)'
    : '0 4px 14px rgba(239, 68, 68, 0.4)';

  // Build property card HTML for DB template
  const propertyCard = `
      <div style="border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);">
        ${safeImageUrl ? `<img src="${safeImageUrl}" alt="${safeTitle}" style="width: 100%; height: 180px; object-fit: cover;">` : '<div style="width: 100%; height: 120px; background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%); display: flex; align-items: center; justify-content: center;"><span style="font-size: 48px;">🏠</span></div>'}
        <div style="padding: 16px;">
          <div style="font-weight: 700; color: #1f2937; font-size: 17px; margin-bottom: 6px;">${safeTitle}</div>
          <div style="font-size: 13px; color: #6b7280; margin-bottom: 16px;" class="ec-text-muted">📍 ${safeAddress}, ${safeCity}</div>
          <div style="background: ${priceBoxBg}; border-radius: 10px; padding: 16px; margin-bottom: 16px;">
            <div style="display: table; width: 100%;">
              <div style="display: table-cell; text-align: center; width: 40%;">
                <div style="font-size: 11px; color: #6b7280; text-transform: uppercase; margin-bottom: 4px;" class="ec-text-muted">Was</div>
                <div style="font-size: 18px; color: #6b7280; text-decoration: line-through;" class="ec-text-muted">€${params.property.previousPrice.toLocaleString()}</div>
              </div>
              <div style="display: table-cell; text-align: center; width: 20%; vertical-align: middle;">
                <div style="font-size: 24px; color: ${arrowColor};">→</div>
              </div>
              <div style="display: table-cell; text-align: center; width: 40%;">
                <div style="font-size: 11px; color: ${nowColor}; text-transform: uppercase; margin-bottom: 4px; font-weight: 600;">Now</div>
                <div style="font-size: 24px; font-weight: 700; color: ${nowColor};">€${params.property.newPrice.toLocaleString()}</div>
              </div>
            </div>
          </div>
          <div style="display: table; width: 100%; background: #f9fafb; border-radius: 8px; padding: 10px;">
            <div style="display: table-row;">
              <div style="display: table-cell; text-align: center; padding: 4px;">
                <div style="font-size: 16px; font-weight: 600; color: #374151;">${params.property.beds}</div>
                <div style="font-size: 11px; color: #6b7280;" class="ec-text-muted">Beds</div>
              </div>
              <div style="display: table-cell; text-align: center; padding: 4px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
                <div style="font-size: 16px; font-weight: 600; color: #374151;">${params.property.baths}</div>
                <div style="font-size: 11px; color: #6b7280;" class="ec-text-muted">Baths</div>
              </div>
              <div style="display: table-cell; text-align: center; padding: 4px;">
                <div style="font-size: 16px; font-weight: 600; color: #374151;">${params.property.sqft.toLocaleString()}</div>
                <div style="font-size: 11px; color: #6b7280;" class="ec-text-muted">Sqft</div>
              </div>
            </div>
          </div>
        </div>
      </div>`;

  // Try DB-driven template first
  const config = await getActiveEmailConfig('saved-search-price-drop');
  if (config) {
    const subjectText = isIncrease
      ? `Price up ${params.property.percentageDrop}% on ${safeTitle}!`
      : `Price dropped on ${safeTitle}!`;
    const previewText = isIncrease
      ? `Up by €${priceDiff.toLocaleString()}`
      : `Save €${priceDiff.toLocaleString()} — ${params.property.percentageDrop}% off`;
    const variables: Record<string, string> = {
      recipientName: safeRecipientName,
      userName: safeRecipientName,
      searchName: safeSearchName,
      propertyTitle: safeTitle,
      propertyAddress: safeAddress,
      propertyCity: safeCity,
      previousPrice: `€${params.property.previousPrice.toLocaleString()}`,
      oldPrice: `€${params.property.previousPrice.toLocaleString()}`,
      newPrice: `€${params.property.newPrice.toLocaleString()}`,
      priceDiff: `€${priceDiff.toLocaleString()}`,
      savings: `€${priceDiff.toLocaleString()}`,
      percentageDrop: String(params.property.percentageDrop),
      percentDrop: String(params.property.percentageDrop),
      isIncrease: isIncrease ? 'true' : 'false',
      badgeText,
      headlineText,
      subHeadline,
      subjectText,
      previewText,
      introText,
      headerGradient,
      propertyCard,
      propertyId: params.property.id,
      propertyUrl: `${frontendUrl}/property/${params.property.id}`,
      frontendUrl,
      urgencyText,
      ctaText,
    };
    const { html: renderedHtml, subject: renderedSubject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({
      to: params.recipientEmail,
      subject: renderedSubject,
      html: renderedHtml,
      text: isIncrease
        ? `Price up ${params.property.percentageDrop}% on ${params.property.title} (from "${params.searchName}")`
        : `Price dropped ${params.property.percentageDrop}%! Save €${priceDiff.toLocaleString()} on ${params.property.title}`,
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
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6; -webkit-font-smoothing: antialiased;" class="ec-body">
  <!-- Preview text -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    ${isIncrease ? `Price up ${params.property.percentageDrop}%!` : `Save €${priceDiff.toLocaleString()}!`} ${safeTitle} - now €${params.property.newPrice.toLocaleString()} (from "${safeSearchName}")
  </div>

  <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
    <!-- Header -->
    <div style="background: ${headerGradient}; padding: 32px 24px; text-align: center;">
      <div style="display: inline-block; background: rgba(255,255,255,0.2); border-radius: 20px; padding: 6px 16px; margin-bottom: 12px;">
        <span style="color: #ffffff; font-size: 14px; font-weight: 700;" class="ec-text">${badgeText}</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700;">${headlineText}</h1>
      <p style="color: ${subHeadlineColor}; margin: 12px 0 0 0; font-size: 18px; font-weight: 600;">${subHeadline}</p>
      <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0 0; font-size: 13px;">From your search: "${safeSearchName}"</p>
    </div>

    <div style="padding: 24px;">
      <p style="color: #374151; font-size: 15px; margin: 0 0 20px 0;" class="ec-text">
        ${introText}
      </p>

      <!-- Saved Search Context -->
      <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 10px 14px; margin-bottom: 20px;" class="ec-highlight ec-text">
        <p style="color: #0369a1; font-size: 12px; margin: 0; font-weight: 600;">
          🔍 Saved Search: "${safeSearchName}"
        </p>
      </div>

      <!-- Property Card -->
      <div style="border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);">
        ${safeImageUrl ? `<img src="${safeImageUrl}" alt="${safeTitle}" style="width: 100%; height: 180px; object-fit: cover;">` : '<div style="width: 100%; height: 120px; background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%); display: flex; align-items: center; justify-content: center;"><span style="font-size: 48px;">🏠</span></div>'}
        <div style="padding: 16px;">
          <div style="font-weight: 700; color: #1f2937; font-size: 17px; margin-bottom: 6px;">${safeTitle}</div>
          <div style="font-size: 13px; color: #6b7280; margin-bottom: 16px;" class="ec-text-muted">📍 ${safeAddress}, ${safeCity}</div>

          <!-- Price comparison -->
          <div style="background: ${priceBoxBg}; border-radius: 10px; padding: 16px; margin-bottom: 16px;">
            <div style="display: table; width: 100%;">
              <div style="display: table-cell; text-align: center; width: 40%;">
                <div style="font-size: 11px; color: #6b7280; text-transform: uppercase; margin-bottom: 4px;" class="ec-text-muted">Was</div>
                <div style="font-size: 18px; color: #6b7280; text-decoration: line-through;" class="ec-text-muted">€${params.property.previousPrice.toLocaleString()}</div>
              </div>
              <div style="display: table-cell; text-align: center; width: 20%; vertical-align: middle;">
                <div style="font-size: 24px; color: ${arrowColor};">→</div>
              </div>
              <div style="display: table-cell; text-align: center; width: 40%;">
                <div style="font-size: 11px; color: ${nowColor}; text-transform: uppercase; margin-bottom: 4px; font-weight: 600;">Now</div>
                <div style="font-size: 24px; font-weight: 700; color: ${nowColor};">€${params.property.newPrice.toLocaleString()}</div>
              </div>
            </div>
          </div>

          <!-- Property specs -->
          <div style="display: table; width: 100%; background: #f9fafb; border-radius: 8px; padding: 10px;">
            <div style="display: table-row;">
              <div style="display: table-cell; text-align: center; padding: 4px;">
                <div style="font-size: 16px; font-weight: 600; color: #374151;">${params.property.beds}</div>
                <div style="font-size: 11px; color: #6b7280;" class="ec-text-muted">Beds</div>
              </div>
              <div style="display: table-cell; text-align: center; padding: 4px; border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb;">
                <div style="font-size: 16px; font-weight: 600; color: #374151;">${params.property.baths}</div>
                <div style="font-size: 11px; color: #6b7280;" class="ec-text-muted">Baths</div>
              </div>
              <div style="display: table-cell; text-align: center; padding: 4px;">
                <div style="font-size: 16px; font-weight: 600; color: #374151;">${params.property.sqft.toLocaleString()}</div>
                <div style="font-size: 11px; color: #6b7280;" class="ec-text-muted">Sqft</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Urgency message -->
      <div style="background: ${urgencyBg}; border-radius: 8px; padding: 12px; margin-bottom: 20px; text-align: center;">
        <p style="color: ${urgencyColor}; font-size: 13px; margin: 0;">
          ${urgencyText}
        </p>
      </div>

      <!-- CTA -->
      <a href="${frontendUrl}/property/${safePropertyId}"
         style="display: block; background: ${headerGradient}; color: #ffffff; text-decoration: none; padding: 16px; border-radius: 10px; font-weight: 600; font-size: 16px; text-align: center; box-shadow: ${ctaShadow};" class="ec-cta">
        ${ctaText}
      </a>

      <!-- Secondary action -->
      <p style="text-align: center; margin: 16px 0 0 0;">
        <a href="${frontendUrl}/saved-searches" style="color: #6b7280; font-size: 13px; text-decoration: none;">Manage your saved searches →</a>
      </p>
    </div>

    ${this.generateEmailFooter(unsubscribeToken, 'priceDrops', `Alert from your saved search: "${safeSearchName}"`)}
  </div>
</body>
</html>`;

  const subject = isIncrease
    ? `Price up ${params.property.percentageDrop}% on ${params.property.title} (from "${params.searchName}")`
    : `Price dropped ${params.property.percentageDrop}%! Save €${priceDiff.toLocaleString()} on ${params.property.title}`;

  await this.sendEmail({
    to: params.recipientEmail,
    subject,
    html,
    text: isIncrease
      ? `Heads up, ${params.recipientName}!\n\nA property matching your saved search "${params.searchName}" just went up in price.\n\n${params.property.title}\n${params.property.address}, ${params.property.city}\n\nWas: €${params.property.previousPrice.toLocaleString()}\nNow: €${params.property.newPrice.toLocaleString()}\nIncrease: €${priceDiff.toLocaleString()} (${params.property.percentageDrop}% up)\n\n${params.property.beds} beds · ${params.property.baths} baths · ${params.property.sqft.toLocaleString()} sqft\n\nAct now before the price rises further.\n\nView property: ${frontendUrl}/property/${params.property.id}\n\n© ${new Date().getFullYear()} BalkanEstateᴬᴵ`
      : `Great news, ${params.recipientName}!\n\nA property matching your saved search "${params.searchName}" just dropped in price!\n\n${params.property.title}\n${params.property.address}, ${params.property.city}\n\nWas: €${params.property.previousPrice.toLocaleString()}\nNow: €${params.property.newPrice.toLocaleString()}\nYou save: €${priceDiff.toLocaleString()} (${params.property.percentageDrop}% off)\n\n${params.property.beds} beds · ${params.property.baths} baths · ${params.property.sqft.toLocaleString()} sqft\n\nPrice drops attract buyers fast. Don't miss this opportunity!\n\nView property: ${frontendUrl}/property/${params.property.id}\n\n© ${new Date().getFullYear()} BalkanEstateᴬᴵ`,
    category: 'alerts',
  });
}
