import { emailLogger } from '../../../../infrastructure/logging/logger';
import { escapeHtml, isValidEmail, sanitizeUrl, sanitizeUrlForHtml } from '../../domain/emailHtml';
import { CITY_MARKET_DIGEST_EMAIL_TYPE } from '../../domain/emailTypes';
import { CHANGE_PALETTE, MAX_DIGEST_CITIES, TREND_PALETTE, directionOf, formatEurPerSqm, formatEurPerSqmPlain, formatSignedPct, isFiniteNumber, isRenderableDigestCity } from '../../domain/marketDigestFormat';
import type { CityMarketDigestCity, CityMarketDigestParams, CityMarketDigestSendOutcome } from '../../domain/emailData';
import type { EmailTransport } from './emailTransport';

/**
 * Send the Explore-Cities market update digest.
 *
 * Presentation only: the caller decides which cities are newsworthy and in
 * what order. This method renders them, refuses to send an empty or
 * numerically broken digest, and honours the `cityMarketUpdates` preference —
 * the one email type a reader can switch off without losing any other alert.
 */
export async function sendCityMarketUpdateDigest(this: EmailTransport, params: CityMarketDigestParams): Promise<CityMarketDigestSendOutcome> {
  if (!isValidEmail(params.email)) {
    emailLogger.warn('📧 Skipping city market digest — invalid recipient address');
    return 'invalid';
  }

  const cities = params.cities.filter(isRenderableDigestCity).slice(0, MAX_DIGEST_CITIES);
  if (cities.length === 0) {
    emailLogger.warn(`📧 Skipping city market digest to ${params.email} — no renderable city changes`);
    return 'empty';
  }

  const { token: unsubscribeToken, canSend } = await this.getUnsubscribeInfo(
    params.email,
    CITY_MARKET_DIGEST_EMAIL_TYPE,
  );
  if (!canSend) {
    emailLogger.info(`📧 Skipping city market digest to ${params.email} - user unsubscribed`);
    return 'unsubscribed';
  }

  const branding = await this.getBranding();
  const exploreUrl = sanitizeUrl(params.exploreUrl) || `${branding.frontendUrl}/explore-cities`;

  const [hero, ...rest] = cities;
  const maxMagnitude = Math.max(...cities.map(c => Math.abs(c.changePct)), 1);

  const safeName = escapeHtml(params.userName?.trim() || 'there');
  const safePeriod = escapeHtml(params.periodLabel);

  const heroDirection = directionOf(hero.changePct);
  const heroPalette = CHANGE_PALETTE[heroDirection];

  const heroCard = `
      <div style="background:${heroPalette.wash};border:1px solid ${heroPalette.border};border-radius:16px;padding:20px;" class="ec-highlight ec-text">
        <div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${heroPalette.strong};">
          ${heroDirection === 'down' ? 'Biggest drop' : 'Biggest move'}${hero.isFollowed ? ' · following' : ''}
        </div>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:8px;">
          <tr>
            <td style="vertical-align:middle;">
              <div style="font-size:20px;font-weight:700;color:#111827;" class="ec-text">${escapeHtml(hero.city)}</div>
              <div style="font-size:13px;color:#6b7280;" class="ec-text-muted">${escapeHtml(hero.country)}</div>
            </td>
            <td style="vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:34px;line-height:1.1;font-weight:800;color:${heroPalette.strong};">
                ${heroPalette.arrow} ${formatSignedPct(hero.changePct)}
              </div>
              <div style="font-size:12px;color:#6b7280;" class="ec-text-muted">avg. price / m²</div>
            </td>
          </tr>
        </table>
        <div style="margin-top:12px;font-size:14px;color:#374151;" class="ec-text">
          ${formatEurPerSqm(hero.previousPricePerSqm)} → <strong>${formatEurPerSqm(hero.currentPricePerSqm)}</strong>
        </div>
        ${renderTrendChip(hero)}
      </div>`;

  const cityRows = cities.map(city => {
    const direction = directionOf(city.changePct);
    const palette = CHANGE_PALETTE[direction];
    // Bars are drawn with table cell widths — the only chart primitive every
    // email client renders identically (no images, no CSS gradients).
    const barPct = Math.max(4, Math.round((Math.abs(city.changePct) / maxMagnitude) * 100));

    return `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:10px;">
        <tr>
          <td style="width:34%;padding-right:8px;font-size:13px;font-weight:600;color:#374151;" class="ec-text">
            ${escapeHtml(city.city)}${city.isFollowed ? ' <span style="font-size:10px;color:#6b7280;" class="ec-text-muted">★</span>' : ''}
            <div style="font-size:11px;font-weight:400;color:#9ca3af;" class="ec-text-muted">${escapeHtml(city.country)}</div>
          </td>
          <td style="width:46%;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f3f4f6;border-radius:6px;" class="ec-stat-card">
              <tr>
                <td style="width:${barPct}%;background:${palette.strong};height:10px;border-radius:6px;font-size:0;line-height:0;">&nbsp;</td>
                <td style="width:${100 - barPct}%;font-size:0;line-height:0;">&nbsp;</td>
              </tr>
            </table>
          </td>
          <td style="width:20%;text-align:right;font-size:13px;font-weight:700;color:${palette.strong};white-space:nowrap;">
            ${palette.arrow} ${formatSignedPct(city.changePct)}
          </td>
        </tr>
      </table>`;
  }).join('');

  const detailCards = rest.map(city => {
    const palette = CHANGE_PALETTE[directionOf(city.changePct)];
    const cityUrl = sanitizeUrlForHtml(city.exploreUrl) || sanitizeUrlForHtml(exploreUrl);

    return `
      <div style="border:1px solid #e5e7eb;border-radius:12px;padding:14px;margin-bottom:10px;" class="ec-border ec-text">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr>
            <td style="vertical-align:top;">
              <div style="font-size:15px;font-weight:700;color:#111827;" class="ec-text">${escapeHtml(city.city)}</div>
              <div style="font-size:12px;color:#6b7280;" class="ec-text-muted">${escapeHtml(city.country)}</div>
            </td>
            <td style="vertical-align:top;text-align:right;white-space:nowrap;">
              <div style="font-size:18px;font-weight:700;color:${palette.strong};">${palette.arrow} ${formatSignedPct(city.changePct)}</div>
              <div style="font-size:11px;color:#6b7280;" class="ec-text-muted">${formatEurPerSqm(city.previousPricePerSqm)} → ${formatEurPerSqm(city.currentPricePerSqm)}</div>
            </td>
          </tr>
        </table>
        ${renderTrendChip(city)}
        ${renderCityMetrics(city)}
        <div style="margin-top:10px;">
          <a href="${cityUrl}" style="font-size:12px;font-weight:600;color:#0252CD;text-decoration:none;" class="ec-link">View ${escapeHtml(city.city)} market →</a>
        </div>
      </div>`;
  }).join('');

  const sourceNames = Array.from(
    new Set(cities.map(c => c.sourceName?.trim()).filter((s): s is string => !!s)),
  ).slice(0, 3);

  const inner = `
  <div style="max-width:600px;margin:0 auto;background-color:#ffffff;" class="ec-card">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#0252CD 0%,#0369a1 100%);padding:32px 24px;text-align:center;" class="ec-header">
      <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:700;">🌍 City Market Update</h1>
      <p style="color:#bfdbfe;margin:8px 0 0 0;font-size:13px;">${safePeriod}</p>
    </div>

    <div style="padding:24px;">
      <p style="color:#374151;font-size:16px;margin:0 0 6px 0;" class="ec-text">Hi <strong>${safeName}</strong>,</p>
      <p style="color:#6b7280;font-size:14px;margin:0 0 20px 0;" class="ec-text-muted">
        ${cities.length === 1
          ? 'One Balkan city moved enough to be worth your attention:'
          : `${cities.length} Balkan cities moved enough to be worth your attention — biggest mover first:`}
      </p>

      ${heroCard}

      <!-- Comparison bars -->
      <div style="margin-top:24px;">
        <div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#6b7280;margin-bottom:10px;" class="ec-text-muted">
          Change in average price / m²
        </div>
        ${cityRows}
      </div>

      ${detailCards ? `
      <!-- Per-city detail -->
      <div style="margin-top:24px;">
        <div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#6b7280;margin-bottom:10px;" class="ec-text-muted">
          The rest of the movers
        </div>
        ${detailCards}
      </div>` : ''}

      <!-- CTA -->
      <div style="margin-top:28px;text-align:center;">
        <a href="${sanitizeUrlForHtml(exploreUrl)}"
           style="display:inline-block;background:linear-gradient(135deg,#0252CD 0%,#0369a1 100%);color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;font-size:14px;" class="ec-cta">
          Explore all cities →
        </a>
      </div>

      ${sourceNames.length > 0 ? `
      <p style="margin:20px 0 0 0;font-size:11px;color:#9ca3af;text-align:center;" class="ec-text-muted">
        Figures sourced from ${escapeHtml(sourceNames.join(', '))}.
      </p>` : ''}
    </div>

    ${this.generateEmailFooter(
      unsubscribeToken,
      CITY_MARKET_DIGEST_EMAIL_TYPE,
      'You receive this because Explore-Cities market updates are enabled on your account.',
      branding,
    )}
  </div>`;

  const heroHeadline = `${hero.city} ${heroDirection === 'down' ? 'down' : 'up'} ${formatSignedPct(hero.changePct)}`;
  const preheader = cities.length > 1
    ? `${heroHeadline} · ${cities.length - 1} more ${cities.length === 2 ? 'city' : 'cities'} moved`
    : heroHeadline;

  await this.sendEmail({
    to: params.email,
    subject: `🌍 ${heroHeadline} — your city market update`,
    html: this.wrapEmailHtml(inner, preheader),
    text: buildCityMarketDigestText({ ...params, cities }, exploreUrl),
    category: 'alerts',
  });

  return 'sent';
}

/**
 * Market-trend chip. A re-labelled market ("stable → rising") is called out
 * explicitly, because that is the part a reader cannot infer from a percentage.
 */
function renderTrendChip(city: CityMarketDigestCity): string {
  const trend = TREND_PALETTE[city.marketTrend];
  const label = city.trendChanged && city.previousMarketTrend !== city.marketTrend
    ? `${TREND_PALETTE[city.previousMarketTrend].label} → ${trend.label}`
    : trend.label;

  return `
        <div style="margin-top:10px;">
          <span style="display:inline-block;background:${trend.wash};color:${trend.strong};font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;">
            ${trend.icon} ${escapeHtml(label)}
          </span>
        </div>`;
}

/** Secondary metrics, each rendered only when the caller supplied a usable number. */
function renderCityMetrics(city: CityMarketDigestCity): string {
  const metrics: string[] = [];

  if (isFiniteNumber(city.rentalYieldPct)) {
    metrics.push(`Rental yield <strong>${city.rentalYieldPct.toFixed(1)}%</strong>`);
  }
  if (isFiniteNumber(city.daysOnMarket)) {
    metrics.push(`${Math.round(city.daysOnMarket)} days on market`);
  }
  if (isFiniteNumber(city.listingsCount)) {
    metrics.push(`${Math.round(city.listingsCount).toLocaleString()} active listings`);
  }
  if (metrics.length === 0) return '';

  return `
        <div style="margin-top:8px;font-size:12px;color:#6b7280;" class="ec-text-muted">${metrics.join(' · ')}</div>`;
}

/** Plain-text alternative — same facts, no markup. */
function buildCityMarketDigestText(params: CityMarketDigestParams, exploreUrl: string): string {
  const lines = params.cities.map(city => {
    const arrow = city.changePct > 0 ? 'up' : city.changePct < 0 ? 'down' : 'flat';
    return `- ${city.city}, ${city.country}: ${arrow} ${formatSignedPct(city.changePct)} `
      + `(${formatEurPerSqmPlain(city.previousPricePerSqm)} -> ${formatEurPerSqmPlain(city.currentPricePerSqm)} per m²)`;
  });

  return [
    `Hi ${params.userName?.trim() || 'there'},`,
    '',
    `City market update for ${params.periodLabel}:`,
    '',
    ...lines,
    '',
    `Explore all cities: ${exploreUrl}`,
  ].join('\n');
}
