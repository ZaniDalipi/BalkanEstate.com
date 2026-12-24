import * as cheerio from 'cheerio';
import { applyLabelValue } from '../../domain/attributes/applyAttribute';
import { type Mapped } from './mappedFields';

/**
 * Extract fields from Balkan/European real estate label-value block patterns.
 * Covers Croatian, Bosnian, Serbian (Latin+Cyrillic), Slovenian, Macedonian,
 * Bulgarian, Albanian, Romanian, Greek, Hungarian, German, French, Italian,
 * and English — matching labels as displayed on detail pages.
 */
export const extractBalkanLabelValues = ($: cheerio.CheerioAPI, baseUrl: string, target: Mapped): void => {
  // Pattern 1: <dt>Label</dt><dd>Value</dd>
  $('dl dt, dl th').each((_, el) => {
    applyLabelValue(target, $(el).text().trim(), $(el).next('dd, td').text().trim());
  });

  // Pattern 2: table rows <tr><th>Label</th><td>Value</td></tr>
  $('tr').each((_, el) => {
    const cells = $(el).find('th, td');
    if (cells.length >= 2) {
      applyLabelValue(target, $(cells[0]).text().trim(), $(cells[1]).text().trim());
    }
  });

  // Pattern 3: sibling label/value elements
  const labelSelectors = [
    '[class*="label"]:not(label)', '[class*="naziv"]', '[class*="opis-polja"]',
    '[class*="field-label"]', '[class*="prop-label"]', '[class*="info-label"]',
    '[class*="detail-label"]', '[class*="spec-label"]', '[class*="attr-label"]',
    '[class*="feature-label"]', '[class*="property-label"]',
  ];
  for (const sel of labelSelectors) {
    $(sel).each((_, el) => {
      const label = $(el).text().trim();
      const valueEl = $(el).next();
      const value = valueEl.text().trim()
        || $(el).siblings('[class*="value"],[class*="vrijednost"],[class*="field-value"],[class*="prop-value"],[class*="info-value"],[class*="detail-value"]').first().text().trim();
      applyLabelValue(target, label, value);
    });
  }

  // Pattern 4: icon-box / feature-item grids (label + value as sibling children)
  const boxSelectors = [
    '[class*="info-box"]', '[class*="property-feature"]', '[class*="detail-item"]',
    '[class*="listing-detail"]', '[class*="spec-item"]', '[class*="feature-item"]',
    '[class*="attr-item"]', '[class*="attribute-item"]', '[class*="param-item"]',
    '[class*="characteristic"]', '[class*="property-info"]', '[class*="prop-item"]',
  ];
  for (const sel of boxSelectors) {
    $(sel).each((_, el) => {
      const texts: string[] = [];
      $(el).children().each((__, ch) => {
        const t = $(ch).text().trim();
        if (t) texts.push(t);
      });
      if (texts.length >= 2) {
        // Try both orderings since some sites put label first, others last
        applyLabelValue(target, texts[texts.length - 1], texts[0]);
        applyLabelValue(target, texts[0], texts[texts.length - 1]);
      }
    });
  }

  // Pattern 5: scan for "Label: Value" text in spans/divs/paragraphs
  $('span, div, p, li').each((_, el) => {
    const $el = $(el);
    // Skip elements that have children (only look at leaf text)
    if ($el.children().length > 1) return;
    const text = $el.text().trim();
    const colonIdx = text.indexOf(':');
    if (colonIdx > 0 && colonIdx < text.length - 1 && colonIdx < 40) {
      const label = text.slice(0, colonIdx).trim();
      const value = text.slice(colonIdx + 1).trim();
      if (label && value && label.length < 40) applyLabelValue(target, label, value);
    }
  });

  void baseUrl;
};

/**
 * Extract beds and baths from data-attributes and CSS classes that appear on
 * modern real estate sites where the count is stored in a widget attribute
 * rather than plain text (e.g. <span data-bedrooms="3"> or <div class="rooms">3</div>).
 */
export const extractStructuredBedsAndBaths = ($: cheerio.CheerioAPI, target: Mapped): void => {
  // ── Beds ──────────────────────────────────────────────────────────────────
  if (!target.beds) {
    // data-* attributes
    const bedAttrs = ['data-bedrooms', 'data-beds', 'data-rooms', 'data-num-rooms',
      'data-num-bedrooms', 'data-bedroom-count', 'data-room-count'];
    for (const attr of bedAttrs) {
      const el = $(`[${attr}]`).first();
      if (el.length) {
        const n = parseInt(el.attr(attr) ?? '', 10);
        if (n >= 1 && n <= 20) { target.beds = n; break; }
      }
    }
  }
  if (!target.beds) {
    // CSS class selectors — extract the numeric text content
    const bedSelectors = [
      '.bedrooms .count, .bedrooms .value, .bedrooms .num',
      '.rooms .count, .rooms .value, .rooms-count',
      '.property-rooms, .listing-rooms',
      '[class*="bedrooms"] [class*="count"], [class*="bedrooms"] [class*="value"]',
      '[class*="rooms"] [class*="count"], [class*="rooms"] [class*="value"]',
      '[class*="sobe"] [class*="broj"], [class*="sobe"] [class*="count"]',
    ];
    for (const sel of bedSelectors) {
      const el = $(sel).first();
      if (el.length) {
        const n = parseInt(el.text().trim(), 10);
        if (n >= 1 && n <= 20) { target.beds = n; break; }
      }
    }
  }

  // ── Baths ─────────────────────────────────────────────────────────────────
  if (!target.baths) {
    const bathAttrs = ['data-bathrooms', 'data-baths', 'data-num-bathrooms', 'data-bathroom-count'];
    for (const attr of bathAttrs) {
      const el = $(`[${attr}]`).first();
      if (el.length) {
        const n = parseInt(el.attr(attr) ?? '', 10);
        if (n >= 1 && n <= 10) { target.baths = n; break; }
      }
    }
  }
  if (!target.baths) {
    const bathSelectors = [
      '.bathrooms .count, .bathrooms .value, .bathrooms .num',
      '.baths .count, .baths .value, .baths-count',
      '[class*="bathrooms"] [class*="count"], [class*="bathrooms"] [class*="value"]',
      '[class*="kupatilo"] [class*="count"], [class*="kupatilo"] [class*="value"]',
      '[class*="bath"] [class*="count"], [class*="bath"] [class*="value"]',
    ];
    for (const sel of bathSelectors) {
      const el = $(sel).first();
      if (el.length) {
        const n = parseInt(el.text().trim(), 10);
        if (n >= 1 && n <= 10) { target.baths = n; break; }
      }
    }
  }

  // ── Area from data attributes ─────────────────────────────────────────────
  if (!target.sqft) {
    const areaAttrs = ['data-area', 'data-sqm', 'data-size', 'data-floor-area', 'data-surface'];
    for (const attr of areaAttrs) {
      const el = $(`[${attr}]`).first();
      if (el.length) {
        const n = parseFloat(el.attr(attr) ?? '');
        if (n >= 10 && n <= 50_000) { target.sqft = n; break; }
      }
    }
  }
};

/**
 * Smart text extraction with strict context. Only fills target fields that
 * weren't already populated by JSON-LD/OG/microdata (the more reliable sources).
 *
 * Conservative on purpose: we'd rather miss a field than fabricate one. False
 * positives have a real cost — they end up as wrong data in the listings page.
 */
export const extractSmartFieldsFromText = ($: cheerio.CheerioAPI, target: Mapped): void => {
  // Strip noise (navigation, scripts, styles, footer) before scanning so we
  // don't pick up "20 results", "5 stars", site-wide phone numbers, etc.
  const $clone = cheerio.load($.html());
  $clone('nav, header, footer, script, style, noscript, .menu, .navigation, .breadcrumb, .header, .footer, .nav, .ads, .advert, [role="navigation"], [role="banner"], [role="contentinfo"]').remove();

  // Prefer the main content area; fall back to body if no main is identified.
  const mainScope = $clone('main, article, [itemtype*="Product"], [itemtype*="Place"], [class*="listing"], [class*="property"], [id*="listing"], [id*="property"]').first();
  const scope = mainScope.length ? mainScope : $clone('body');

  const textContent = scope
    .text()
    .replace(/\s+/g, ' ')
    .trim();

  if (!textContent || textContent.length < 20) return;

  // Helper: parse a numeric string and validate against a sane range.
  const parseRanged = (s: string, min: number, max: number, allowDecimals = false): number | null => {
    const cleaned = allowDecimals ? s.replace(',', '.') : s.replace(/[.,\s]/g, '');
    const n = allowDecimals ? parseFloat(cleaned) : parseInt(cleaned, 10);
    if (!Number.isFinite(n) || n < min || n > max) return null;
    return n;
  };

  // Smart price extraction — currency must be adjacent to a sufficiently large number.
  if (target.price == null || target.price === '') {
    const pricePatterns = [
      /(?:€|EUR|USD|\$|£|GBP|CHF|RSD|HRK|kn|MKD|ден|BAM|KM|RON|BGN|лв\.?|ALL|Lek|HUF|Ft|TRY|TL|PLN|CZK|SEK|NOK|DKK)\s*([\d][\d.,\s]*[\d](?:\s*[KMB])?)(?!\d)/i,
      /(?<!\d)([\d][\d.,\s]*[\d](?:\s*[KMB])?)\s*(?:€|EUR|USD|\$|£|GBP|CHF|RSD|HRK|kn|MKD|ден|BAM|KM|RON|BGN|лв\.?|ALL|Lek|HUF|Ft|TRY|TL|PLN|CZK|SEK|NOK|DKK)\b/i,
    ];
    for (const re of pricePatterns) {
      const m = textContent.match(re);
      if (!m) continue;
      const numStr = m[1].replace(/[^\d.,KMB]/gi, '');
      const num = parseFloat(numStr.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'));
      if (!Number.isFinite(num) || num < 100 || num > 100_000_000) continue;
      target.price = m[0].trim();
      break;
    }
  }

  // Beds — require word boundary, reject anything outside 1..15.
  // Prefer "spavaće sobe" (sleeping rooms = bedrooms) over bare "sobe" (rooms).
  if (target.beds == null || target.beds === '') {
    const m = textContent.match(
      /(?<![.\d])(\d{1,2})\s*(?:bed(?:room)?s?|spava[cć][ae]\s+sobe?|soba|sobi|sobe|chambre[s]?|habitaci[oó]n(?:es)?|zimmer|schlafzimmer)\b/i
    );
    if (m) {
      const n = parseRanged(m[1], 1, 15);
      if (n != null) target.beds = n;
    }
  }

  // Baths — full words only; `wc` is too prone to false matches.
  if (target.baths == null || target.baths === '') {
    const m = textContent.match(
      /(?<![.\d])(\d{1,2})\s*(?:bath(?:room)?s?|kupatil[ao]?|toilets?|salle\s+de\s+bain|badezimmer|ba[nñ]os?)\b/i
    );
    if (m) {
      const n = parseRanged(m[1], 1, 10);
      if (n != null) target.baths = n;
    }
  }

  // Area — require explicit m² / m2 / sqm unit and avoid letter-prefixed false hits.
  if (target.sqft == null || target.sqft === '') {
    const m = textContent.match(
      /(?<![A-Za-z])(\d{2,5}(?:[.,]\d{1,2})?)\s*(?:m²|m2|sqm|sq\.?\s*m\.?|square\s*meters?|qm|kvadrata?)\b/i
    );
    if (m) {
      const n = parseRanged(m[1], 10, 50_000, true);
      if (n != null) target.sqft = n;
    }
  }

  // Living rooms — explicit phrase only.
  if (target.livingRooms == null || target.livingRooms === '') {
    const m = textContent.match(
      /(?<![.\d])(\d{1,2})\s*(?:living\s+rooms?|sitting\s+rooms?|dnevn[ai]\s+sob[ae]|wohnzimmer|salon)s?\b/i
    );
    if (m) {
      const n = parseRanged(m[1], 1, 5);
      if (n != null) target.livingRooms = n;
    }
  }

  // Parking — explicit "parking" or "garage" with a count, not a free-floating number.
  if (target.parking == null || target.parking === '') {
    const m = textContent.match(
      /(?<![.\d])(\d{1,2})\s*(?:parking\s+(?:spots?|spaces?|places?)|parking\s+lots?|parkir(?:ali[sš]ta?|no\s+mjesto)|garage[s]?|garaž[ae]|stellpl[aä]tze?)\b/i
    );
    if (m) {
      const n = parseRanged(m[1], 1, 10);
      if (n != null) target.parking = n;
    }
  }
};
