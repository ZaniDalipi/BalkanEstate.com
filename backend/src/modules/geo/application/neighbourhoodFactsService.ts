/**
 * Facts about every neighbourhood of a city, each from a named source:
 *  - area of the drawn shape, amenities inside it — OpenStreetMap
 *  - population — the OSM `population` tag, else Wikidata (P1082)
 *  - description and photo — the Wikipedia article / Wikidata item the
 *    neighbourhood's own OSM tags point to (no searching by name)
 *
 * Built after the shapes (geoDataService) and cached for 30 days; an entry
 * where a source failed is retried after a day.
 */

import { apiLogger } from '../../../infrastructure/logging/logger';
import { createPromiseCache } from '../../../shared/utils/promiseCache';
import NeighbourhoodFacts from '../infrastructure/models/NeighbourhoodFacts';
import { getCityGeoData } from './geoDataService';
import type { GeoJSONFeature } from '../domain/neighbourhoods/overpassToGeoJSON';
import type { AreaGeometry, Ring } from '../domain/neighbourhoods/types';
import { runOverpass } from '../domain/neighbourhoods/fetchCityOsm';
import { buildAmenityQuery, parseAmenityResponse, type Bbox } from '../domain/neighbourhoods/facts/amenityQuery';
import { countAmenities } from '../domain/neighbourhoods/facts/countAmenities';
import { assembleFacts, type WikiPieces } from '../domain/neighbourhoods/facts/assembleFacts';
import { fetchSummary, fetchWikidata } from '../domain/neighbourhoods/facts/wikiClient';
import { COUNTRY_WIKI_LANG, parseWikipediaTag, type WikiSummary } from '../domain/neighbourhoods/facts/wikiParsing';
import type { NeighbourhoodFacts as Facts } from '../domain/neighbourhoods/facts/types';

const FACTS_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const INCOMPLETE_TTL_MS = 24 * 60 * 60 * 1000;
/** Bump when the facts change shape, so cached cities are rebuilt. */
const FACTS_SCHEMA_VERSION = 1;
/** Parallel Wikipedia/Wikidata requests — polite to the public APIs. */
const WIKI_CONCURRENCY = 4;

function bboxOf(features: readonly GeoJSONFeature[]): Bbox {
  const box = { south: Infinity, west: Infinity, north: -Infinity, east: -Infinity };
  for (const f of features) {
    const g = f.geometry as AreaGeometry;
    const polygons = g.type === 'Polygon' ? [g.coordinates as Ring[]] : (g.coordinates as Ring[][]);
    for (const [outer] of polygons) {
      for (const [lng, lat] of outer ?? []) {
        box.south = Math.min(box.south, lat); box.north = Math.max(box.north, lat);
        box.west = Math.min(box.west, lng); box.east = Math.max(box.east, lng);
      }
    }
  }
  return box;
}

async function mapLimited<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** Wikidata + up to two summaries (English and the country's language). */
async function wikiFor(feature: GeoJSONFeature, localLang: string | undefined): Promise<{ pieces: WikiPieces; ok: boolean }> {
  const p = feature.properties;
  const qid = typeof p.wikidata === 'string' ? p.wikidata : null;
  const tag = parseWikipediaTag(typeof p.wikipedia === 'string' ? p.wikipedia : null);
  if (!qid && !tag) return { pieces: { wikidata: null, summaries: [] }, ok: true };

  let ok = true;
  const wikidata = qid ? await fetchWikidata(qid).catch(() => { ok = false; return null; }) : null;

  const titles = new Map<string, string>();
  if (tag) titles.set(tag.lang, tag.title);
  for (const lang of ['en', localLang]) {
    if (lang && !titles.has(lang) && wikidata?.sitelinks[lang]) titles.set(lang, wikidata.sitelinks[lang]);
  }
  const wanted = [...titles].filter(([lang]) => lang === 'en' || lang === localLang || lang === tag?.lang).slice(0, 2);

  const summaries: WikiSummary[] = [];
  for (const [lang, title] of wanted) {
    const summary = await fetchSummary(lang, title).catch(() => { ok = false; return null; });
    if (summary) summaries.push(summary);
  }
  return { pieces: { wikidata, summaries }, ok };
}

async function buildFacts(city: string, country: string): Promise<{ facts: Facts[]; complete: boolean } | null> {
  const geo = await getCityGeoData(city, country);
  const features = geo?.boundaries.features ?? [];
  if (features.length === 0) return null;

  let complete = true;
  let counts: ReturnType<typeof countAmenities> | null = null;
  try {
    const points = parseAmenityResponse(await runOverpass(buildAmenityQuery(bboxOf(features)), 100000));
    counts = countAmenities(features.map(f => f.geometry as AreaGeometry), points);
  } catch (err) {
    complete = false;
    apiLogger.warn(`Amenity lookup failed for ${city}, ${country}:`, err);
  }

  const wiki = await mapLimited(features, WIKI_CONCURRENCY, f => wikiFor(f, COUNTRY_WIKI_LANG[country]));
  if (wiki.some(w => !w.ok)) complete = false;

  const facts = features.map((f, i) => assembleFacts(f, counts?.[i] ?? null, wiki[i].pieces));
  return { facts, complete };
}

const inFlight = createPromiseCache<{ facts: Facts[]; complete: boolean } | null>(10 * 60 * 1000, 200, 5 * 60 * 1000);

export async function getNeighbourhoodFacts(city: string, country: string): Promise<Facts[]> {
  try {
    const cached = await NeighbourhoodFacts.findOne({ city, country }).lean();
    if (cached && cached.schemaVersion >= FACTS_SCHEMA_VERSION) {
      const ttl = cached.complete ? FACTS_TTL_MS : INCOMPLETE_TTL_MS;
      if (Date.now() - cached.lastUpdated.getTime() < ttl) return cached.facts;
    }
  } catch (err) {
    apiLogger.warn(`NeighbourhoodFacts cache lookup failed for ${city}/${country}:`, err);
  }

  const built = await inFlight.get(`${city}|${country}`, () => buildFacts(city, country));
  if (!built) return [];

  NeighbourhoodFacts.findOneAndUpdate(
    { city, country },
    { facts: built.facts, complete: built.complete, schemaVersion: FACTS_SCHEMA_VERSION, lastUpdated: new Date() },
    { upsert: true },
  ).catch(err => apiLogger.warn(`NeighbourhoodFacts save failed for ${city}/${country}:`, err));

  return built.facts;
}
