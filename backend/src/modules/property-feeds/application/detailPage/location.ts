import * as cheerio from 'cheerio';
import { CITY_SLUG_MAP, COUNTRY_SLUG_MAP } from '../../../../shared/places/locationLookup';
import { acceptLocationGuesses } from '../../../../shared/places/location';
import { placeBesideMarkerIcon } from '../../domain/attributes/htmlPatterns';
import { type Mapped } from './mappedFields';

// Generic words that appear in breadcrumbs/navigation and are never city names.
const LOCATION_NOISE = new Set([
  'home', 'back', 'all', 'search', 'results', 'more', 'next', 'previous', 'page',
  'properties', 'listings', 'real estate', 'for sale', 'for rent', 'rent', 'buy', 'sell',
  'contact', 'about', 'help', 'login', 'register', 'account', 'menu',
  // Albanian
  'prona', 'ne shitje', 'me qira', 'kreu',
  // Croatian / Bosnian / Serbian
  'nekretnine', 'prodaja', 'najam', 'pretraga', 'pocetna', 'početna',
  // Bulgarian / Romanian / Greek
  'начало', 'имоти', 'acasa', 'proprietati', 'αρχική', 'ακίνητα',
]);

const isNoisyLocationText = (text: string): boolean => {
  const lower = text.toLowerCase().trim();
  return LOCATION_NOISE.has(lower) || lower.length < 2 || lower.length > 60
    || /^\d+$/.test(lower);          // bare numbers
};

export const extractStructuredLocationFromHtml = ($: cheerio.CheerioAPI, target: Mapped, baseUrl = ''): void => {
  // 1. itemprop attributes (most structured)
  if (!target.address) {
    const el = $('[itemprop="streetAddress"]').first();
    if (el.length) target.address = el.text().trim();
  }
  if (!target.city) {
    const el = $('[itemprop="addressLocality"]').first();
    if (el.length) target.city = el.text().trim();
  }
  if (!target.country) {
    const el = $('[itemprop="addressCountry"]').first();
    if (el.length) target.country = el.text().trim();
  }

  // 1b. Geo meta tags (<meta name="geo.placename" content="Tirana, Albania">)
  const geoPlacename = $('meta[name="geo.placename"]').attr('content')?.trim();
  if (geoPlacename) {
    const parts = geoPlacename.split(',').map(p => p.trim()).filter(Boolean);
    if (!target.city && parts[0]) target.city = parts[0];
    if (!target.country && parts[1]) target.country = parts[1];
  }
  if (!target.country) {
    const geoRegion = $('meta[name="geo.region"]').attr('content')?.trim();
    if (geoRegion) target.country = geoRegion.split('-')[0]?.trim() || geoRegion;
  }
  if (!target.lat) {
    const icbm = $('meta[name="ICBM"]').attr('content')?.trim();
    if (icbm) {
      const [lat, lng] = icbm.split(',').map(s => s.trim());
      if (lat) target.lat = lat;
      if (lng) target.lng = lng;
    }
  }

  // 2. data-* attributes
  if (!target.city) {
    const el = $('[data-city]').first();
    if (el.length) target.city = (el.attr('data-city') ?? '').trim() || undefined;
  }
  if (!target.lat) {
    const el = $('[data-lat]').first();
    if (el.length) target.lat = el.attr('data-lat');
  }
  if (!target.lng) {
    const el = $('[data-lng],[data-lon]').first();
    if (el.length) target.lng = el.attr('data-lng') ?? el.attr('data-lon');
  }

  // Steps 3–4d guess the location from page layout. Their guesses are only
  // kept when they hold up (see acceptLocationGuesses): layout guessing
  // otherwise turns a "Load more" button into city "Load", country "More".
  const seed = (): Mapped => ({ city: target.city, country: target.country, address: target.address });
  /** Text next to a location label or in a location-named element. */
  const labelled = seed();
  /** Any short text in an element whose class mentions location / place / geo, or the page title. */
  const chips = seed();
  // The place shown beside a map-marker icon — `<i class="la la-map-marker"></i>Banjole`.
  const marker = placeBesideMarkerIcon($);
  if (marker && !labelled.city) {
    labelled.city = marker.split(',')[0].trim();
    if (marker.includes(',') && !labelled.address) labelled.address = marker;
  }

  // 3. CSS class selectors for location chips/headers common on Balkan RE sites
  if (!labelled.city) {
    const locationSelectors = [
      '[class*="location-city"]', '[class*="city-name"]', '[class*="property-city"]',
      '[class*="listing-city"]', '[class*="grad"]', '[class*="lokacija"]',
      '.location .city', '.property-location .city',
      '[data-field="city"]', '[data-field="location"]',
    ];
    for (const sel of locationSelectors) {
      const el = $(sel).first();
      const text = el.text().trim();
      if (text && text.length < 80 && text.length > 1) {
        const candidate = text.split(/[,/]/)[0].trim();
        if (!isNoisyLocationText(candidate)) {
          labelled.city = candidate;
          break;
        }
      }
    }
  }

  // 4. Location header chips — e.g. "Shijak Albania" in a single element.
  //    Deliberately excludes h1/h2/title — those are almost always the property
  //    title, not the address, and including them caused the title to be stored
  //    in the address field on sites like Century 21 Albania.
  if (!chips.city || !chips.country) {
    const chipSelectors = [
      '[class*="location"]', '[class*="address"]', '[class*="adresa"]',
      '[class*="property-address"]', '[class*="listing-address"]',
      '[class*="property-location"]', '[class*="listing-location"]',
      '[class*="breadcrumb"]', '.breadcrumb', 'nav.breadcrumb',
      '[class*="place"]', '[class*="geo"]', '[class*="region"]',
      'nav .location', 'header .location', 'footer .location',
    ];
    outer: for (const sel of chipSelectors) {
      const elements = $(sel).toArray();
      for (const el of elements) {
        if (chips.city && chips.country) break outer;
        const $el = $(el);
        // For headers/titles, include up to 5 children; for other selectors, keep tight
        const tagName = ((el as any).tagName || '').toLowerCase();
        const maxChildren = /^h[1-6]$|title/i.test(tagName) ? 5 : 3;
        if ($el.children().length > maxChildren) continue;
        let text = $el.text().replace(/\s+/g, ' ').trim();
        // Skip if too long or too short
        if (!text || text.length < 2 || text.length > 180) continue;
        // Remove common noise (word count, currency, numbers at start/end)
        text = text.replace(/^\s*\d+\s*(property|listing|properties|m²|sqm|beds?|m\d)?[,\s]*/, '')
                   .replace(/\s*(\d+\s*(?:property|listing|properties))?$/, '')
                   .trim();

        // Try splitting by comma first (most reliable)
        const commaIdx = text.indexOf(',');
        if (commaIdx > 0 && commaIdx < text.length - 1) {
          const part1 = text.slice(0, commaIdx).trim();
          const part2 = text.slice(commaIdx + 1).trim();
          if (!chips.city && !isNoisyLocationText(part1)) chips.city = part1;
          if (!chips.country && !isNoisyLocationText(part2)) chips.country = part2;
          if (chips.city && chips.country) break outer;
          continue;
        }

        // Try breadcrumb separators — take the last meaningful segments
        if (/\s*\/\s+|\s*>\s*|\s*»\s*|\s*·\s*/.test(text)) {
          const parts = text.split(/\s*(?:\/|>|»|·)\s+/)
            .map(p => p.trim()).filter(p => p.length > 0 && !isNoisyLocationText(p));
          if (parts.length >= 2) {
            if (!chips.city) chips.city = parts[parts.length - 2] ?? parts[0];
            if (!chips.country) chips.country = parts[parts.length - 1];
            if (chips.city && chips.country) break outer;
            continue;
          } else if (parts.length === 1) {
            if (!chips.city) chips.city = parts[0];
            continue;
          }
        }

        // Try space-separated (last word likely country, rest is city)
        const words = text.split(/\s+/);
        if (words.length === 2) {
          if (!chips.city && !isNoisyLocationText(words[0])) chips.city = words[0];
          if (!chips.country && !isNoisyLocationText(words[1])) chips.country = words[1];
          if (chips.city && chips.country) break outer;
        } else if (words.length > 2) {
          // For "8700 m² Land in Xhafzotaj, Durres" → last two words as city/country
          const lastWord = words[words.length - 1];
          const secondLast = words[words.length - 2];
          if (!chips.address) chips.address = text;
          if (!chips.city && !isNoisyLocationText(secondLast)) chips.city = secondLast;
          if (!chips.country && !isNoisyLocationText(lastWord)) chips.country = lastWord;
        }
      }
      if (chips.city) break;
    }
  }

  // 4b. Page <title> — often contains "City, Country" or "in City" patterns
  if (!chips.city || !chips.country) {
    const titleText = $('title').first().text().replace(/\s+/g, ' ').trim();
    if (titleText) {
      // "Apartment in Tirana, Albania — Agency" or "Villa Tirana Albania"
      const inMatch = titleText.match(/\bin\s+([A-ZČŠŽĆĐ][a-zA-ZčšžćđÀ-ÿ\s]{1,30}?)(?:\s*,\s*([A-ZČŠŽĆĐ][a-zA-ZčšžćđÀ-ÿ\s]{1,30}))?(?:\s*[-|·–—|]|$)/);
      if (inMatch) {
        if (!chips.city && inMatch[1]?.trim()) chips.city = inMatch[1].trim();
        if (!chips.country && inMatch[2]?.trim()) chips.country = inMatch[2].trim();
      }
      // "Apartment, Tirana, Albania" — last two comma-separated segments before separator
      if (!chips.city || !chips.country) {
        const segments = titleText.split(/\s*[-–—|·]\s*/)[0].split(',').map(s => s.trim()).filter(Boolean);
        if (segments.length >= 3) {
          const last = segments[segments.length - 1];
          const secondLast = segments[segments.length - 2];
          if (!chips.country && last.length < 40 && /^[A-ZČŠŽĆĐ]/.test(last)) chips.country = last;
          if (!chips.city && secondLast.length < 40 && /^[A-ZČŠŽĆĐ]/.test(secondLast)) chips.city = secondLast;
        }
      }
    }
  }

  // 4d. Keyword-prefixed location in visible text:
  //     "Location: Tirana, Albania", "Lokacija: Zagreb", "Grad: Beograd"
  if (!labelled.city) {
    const LOC_LABEL_RE = /(?:location|lokacija|ciudad|lage|emplacement|posizione|τοποθεσία|vendndodhja|locatie|helyszín|адреса|адрес|lokacija|grad|city|address)\s*[:–-]\s*([^,\n\r<]{2,60}?)(?:\s*,\s*([^,\n\r<]{2,40}?))?(?:\s*$|\s*[<\n])/i;
    const visibleEls = $('p, li, span, div, td, th').toArray();
    for (const el of visibleEls) {
      const $el = $(el);
      if ($el.children('p, div, ul, ol, table').length) continue;
      const text = $el.text().replace(/\s+/g, ' ').trim();
      if (text.length < 5 || text.length > 300) continue;
      const m = text.match(LOC_LABEL_RE);
      if (m?.[1]) {
        const city = m[1].trim().replace(/[.,;]$/, '');
        if (city.length < 60 && city.length > 1) {
          if (!labelled.city) labelled.city = city;
          if (!labelled.country && m[2]?.trim()) labelled.country = m[2].trim().replace(/[.,;]$/, '');
          break;
        }
      }
    }
  }

  acceptLocationGuesses(target, labelled, chips);

  // 4c. URL path — extract city/country from slug segments like /albania/tirana/
  if ((!target.city || !target.country) && baseUrl) {
    try {
      const pathParts = new URL(baseUrl).pathname.toLowerCase()
        .split('/')
        .map(p => p.replace(/[-_]/g, ''))
        .filter(Boolean);
      for (const part of pathParts) {
        if (!target.country) {
          const country = COUNTRY_SLUG_MAP[part];
          if (country) target.country = country;
        }
        if (!target.city) {
          const city = CITY_SLUG_MAP[part];
          if (city) target.city = city;
        }
        if (target.city && target.country) break;
      }
    } catch { /* ignore invalid URLs */ }
  }

  // 5. Property ID — aggressive scanning of all possible sources
  if (!target.propertyId) {
    // 5a. Known data-* attributes (property-id, listing-id, ref, etc.)
    const idAttrs = ['data-property-id', 'data-listing-id', 'data-id', 'data-ref', 'data-sku', 'data-code'];
    for (const attr of idAttrs) {
      const el = $(`[${attr}]`).first();
      const val = el.attr(attr)?.trim();
      if (val && val.length >= 2 && val.length <= 50 && !/^https?:\/\/|^\/|^\d{4}-\d{2}/.test(val)) {
        target.propertyId = val;
        break;
      }
    }
  }

  // 5b. Scan ALL data-* attributes for ID-like values (if not found by name)
  if (!target.propertyId) {
    const allElements = $('*').toArray();
    for (const el of allElements) {
      const attrs = (el as any).attribs || {};
      for (const [key, value] of Object.entries(attrs)) {
        if (!key.startsWith('data-')) continue;
        if (!value || typeof value !== 'string') continue;
        // Skip obvious non-IDs: URLs, dates, colors, CSS, long strings
        if (/^https?:|^\d{4}-\d{2}|^#[0-9A-F]{3,6}$|^(px|em|rem|%|rgba)/.test(value)) continue;
        // ID-like: alphanumeric, hyphen, underscore, max 50 chars
        if (/^[A-Za-z0-9\-_]+$/.test(value) && value.length >= 2 && value.length <= 50) {
          // Prefer attributes with "id", "ref", "code" in their name
          if (/id|ref|code|sku|listing|property/.test(key.toLowerCase())) {
            target.propertyId = value;
            break;
          }
        }
      }
      if (target.propertyId) break;
    }
  }

  // 5c. Text pattern search: "Property ID: Eon140479", "Ref #123", etc.
  if (!target.propertyId) {
    const idPattern = /\b(?:property\s*id|listing\s*id|ref(?:erence)?|reference\s*no|ref\s*(?:no|#|id)?|id\s*(?:oglasa|nekretnine|ponude|imobil|proneese)|objektnummer|sifra\s*oglasa|number|code|sku)\b[:\s#]*([A-Za-z0-9\-_]+)/i;
    const leafElements = $('*').toArray();
    for (const el of leafElements) {
      if (target.propertyId) break;
      const $el = $(el);
      if ($el.children().length > 0) continue;
      const text = $el.text().trim();
      if (text.length < 3 || text.length > 200) continue;
      const m = text.match(idPattern);
      // A reference always has a digit ("ALVS1455", "4471") — not "of" from "Number of rooms".
      if (m && m[1] && m[1].length >= 2 && m[1].length <= 50 && /\d/.test(m[1])) {
        target.propertyId = m[1];
      }
    }
  }
};
