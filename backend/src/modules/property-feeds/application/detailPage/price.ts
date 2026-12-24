import * as cheerio from 'cheerio';
import { type Mapped } from './mappedFields';

export const extractStructuredPriceFromHtml = ($: cheerio.CheerioAPI, target: Mapped): void => {
  if (target.price) return;

  // 1. Known data-* attributes and CSS class selectors (priority order)
  const selectors = [
    '[data-price]', '[data-list-price]', '[data-asking-price]', '[data-amount]',
    '[data-sale-price]', '[data-regular-price]', '[data-final-price]',
    '.price', '.listing-price', '.property-price', '[itemprop="price"]',
    '.asking-price', '.price-tag', '.price-value', '.price-amount',
    '[class*="asking"]', '[class*="price-box"]', '[class*="price-wrap"]',
    '[class*="sale-price"]', '[class*="offer-price"]', '[class*="list-price"]',
  ];
  for (const selector of selectors) {
    const el = $(selector).first();
    if (el.length) {
      const val = el.attr('data-price') ?? el.attr('data-list-price') ??
                  el.attr('data-asking-price') ?? el.attr('data-amount') ??
                  el.attr('data-sale-price') ?? el.attr('content') ?? el.text();
      if (val && /[\d€$£]/.test(val) && val.trim().length < 60) {
        target.price = val.trim();
        return;
      }
    }
  }

  // 2. Scan all data-* attributes for price-like values
  const allElements = $('*').toArray();
  for (const el of allElements) {
    const attrs = (el as any).attribs || {};
    for (const [key, value] of Object.entries(attrs)) {
      if (!key.startsWith('data-')) continue;
      if (!value || typeof value !== 'string') continue;
      // Price pattern: number + currency (€, $, EUR, etc.)
      if (/^\d[\d,.\s]*(?:€|USD|\$|EUR|GBP|£|CHF|RON|BGN|HRK|BAM|RSD|ALL)/.test(value)) {
        target.price = value;
        return;
      }
    }
  }

  // 3. Look for price in aria-label or title attributes (common on modern sites)
  const ariaElements = $('[aria-label*="price"], [aria-label*="Price"], [title*="price"], [title*="Price"]').toArray();
  for (const el of ariaElements) {
    const label = $(el).attr('aria-label') || $(el).attr('title') || '';
    if (/\d[\d,.\s]*(?:€|USD|\$|EUR)/.test(label)) {
      target.price = label;
      return;
    }
  }

  // 4. Keyword-prefixed price in visible text: "Price: 250.000 €", "Cijena: 85 000 EUR"
  const PRICE_LABEL_RE = /(?:price|cijena|cena|cjena|çmimi|preis|prix|prezzo|pret|ár|τιμή|цена)\s*[:–-]\s*((?:€|EUR|USD|\$|£|ALL|Lek|RSD|BAM|KM|MKD|RON|BGN|лв)?\s*[\d][\d\s.,]*[\d]\s*(?:€|EUR|USD|\$|£|ALL|Lek|RSD|BAM|KM|MKD|RON|BGN|лв)?)/i;
  const leafNodes = $('p, li, span, div, td, th, strong, b, h3, h4, h5').toArray();
  for (const el of leafNodes) {
    const $el = $(el);
    if ($el.children('p, div, ul, ol, table').length) continue; // skip containers
    const text = $el.text().replace(/\s+/g, ' ').trim();
    if (text.length < 3 || text.length > 200) continue;
    const m = text.match(PRICE_LABEL_RE);
    if (m?.[1]) {
      target.price = m[1].trim();
      return;
    }
  }
};
