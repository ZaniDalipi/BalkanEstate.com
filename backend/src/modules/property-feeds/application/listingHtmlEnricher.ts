import * as cheerio from 'cheerio';
import { countryFromPageSignals } from '../../../shared/places/location';
import { extractLabelledPairs } from '../domain/attributes/htmlPatterns';
import { extractMapCoordinates } from '../domain/attributes/mapCoordinates';
import { extractBalkanLabelValues, extractSmartFieldsFromText, extractStructuredBedsAndBaths } from './detailPage/labelledFields';
import { extractStructuredLocationFromHtml } from './detailPage/location';
import { type Mapped, setIfMissing } from './detailPage/mappedFields';
import { extractStructuredPriceFromHtml } from './detailPage/price';
import { extractGalleryImages, extractJsonLd, extractMicrodata, extractOpenGraph } from './detailPage/structuredData';

/**
 * Main entry point. Mutates `target` in-place with any fields it can extract
 * from the supplied detail-page HTML. Returns the same object for chaining.
 */
export const enrichFromDetailHtml = (
  html: string,
  baseUrl: string,
  target: Mapped
): Mapped => {
  if (!html || typeof html !== 'string') return target;
  let $: cheerio.CheerioAPI;
  try {
    $ = cheerio.load(html);
  } catch {
    return target;
  }
  // Order matters: JSON-LD → OG → microdata → label blocks → data-attributes →
  // gallery images → structured CSS patterns → smart text (lowest priority).
  extractJsonLd($, baseUrl, target);
  extractOpenGraph($, baseUrl, target);
  extractMicrodata($, baseUrl, target);
  // The map on the page: meta tags, map embeds and links, map scripts…
  if (target.lat == null || target.lng == null) {
    const coords = extractMapCoordinates($);
    if (coords) {
      target.lat = coords.lat;
      target.lng = coords.lng;
    }
  }
  extractBalkanLabelValues($, baseUrl, target);
  extractLabelledPairs($, target);
  extractStructuredBedsAndBaths($, target);
  extractGalleryImages($, baseUrl, target);
  extractStructuredPriceFromHtml($, target);
  extractStructuredLocationFromHtml($, target, baseUrl);
  extractSmartFieldsFromText($, target);
  // Fallback for the country: the site's own (language, domain, phone prefix).
  setIfMissing(target, 'pageCountry', countryFromPageSignals(html, baseUrl));
  return target;
};
