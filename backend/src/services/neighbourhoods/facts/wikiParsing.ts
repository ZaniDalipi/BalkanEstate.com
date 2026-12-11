/**
 * Pure readers for the Wikipedia/Wikidata pages OSM ties to a neighbourhood.
 * Only pages named by the neighbourhood's own `wikipedia`/`wikidata` tags are
 * read — never a search — so the facts are about that very place.
 */

import { createHash } from 'crypto';

export interface WikiSummary {
  lang: string;
  text: string;
  url: string;
  thumbnail: string | null;
}

export interface WikidataFacts {
  /** Article titles by language code: { en: 'Blloku', sq: 'Blloku' }. */
  sitelinks: Record<string, string>;
  population: number | null;
  /** Commons file name of the item's image (P18). */
  imageFile: string | null;
}

/** `sq:Blloku` → { lang: 'sq', title: 'Blloku' } */
export function parseWikipediaTag(tag: string | null | undefined): { lang: string; title: string } | null {
  const match = /^([a-z-]{2,12}):(.+)$/.exec((tag ?? '').trim());
  return match ? { lang: match[1], title: match[2].trim() } : null;
}

interface Claim {
  rank?: string;
  mainsnak?: { datavalue?: { value?: unknown } };
  qualifiers?: Record<string, Array<{ datavalue?: { value?: { time?: string } } }>>;
}

function claimTime(claim: Claim): string {
  return claim.qualifiers?.P585?.[0]?.datavalue?.value?.time ?? '';
}

/** The preferred claim, else the one with the latest "point in time" (P585). */
function bestClaim(claims: Claim[] | undefined): Claim | null {
  const usable = (claims ?? []).filter(c => c.rank !== 'deprecated' && c.mainsnak?.datavalue);
  if (usable.length === 0) return null;
  const preferred = usable.find(c => c.rank === 'preferred');
  if (preferred) return preferred;
  return [...usable].sort((a, b) => claimTime(b).localeCompare(claimTime(a)))[0];
}

export function parseWikidataEntity(json: unknown, qid: string): WikidataFacts | null {
  const entity = (json as { entities?: Record<string, unknown> })?.entities?.[qid] as {
    sitelinks?: Record<string, { site: string; title: string }>;
    claims?: Record<string, Claim[]>;
  } | undefined;
  if (!entity) return null;

  const sitelinks: Record<string, string> = {};
  for (const [site, link] of Object.entries(entity.sitelinks ?? {})) {
    const m = /^([a-z_-]+)wiki$/.exec(site);
    if (m && link?.title && m[1] !== 'commons' && m[1] !== 'species') sitelinks[m[1].replace(/_/g, '-')] = link.title;
  }

  const popValue = bestClaim(entity.claims?.P1082)?.mainsnak?.datavalue?.value as { amount?: string } | undefined;
  const population = popValue?.amount ? Math.round(Math.abs(parseFloat(popValue.amount))) : null;

  const image = bestClaim(entity.claims?.P18)?.mainsnak?.datavalue?.value;

  return {
    sitelinks,
    population: population && Number.isFinite(population) && population > 0 ? population : null,
    imageFile: typeof image === 'string' && image.trim() ? image.trim() : null,
  };
}

/** Wikipedia REST summary → our summary; null for disambiguation or empty pages. */
export function parseSummary(json: unknown, lang: string): WikiSummary | null {
  const s = json as {
    type?: string;
    extract?: string;
    thumbnail?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
  } | null;
  if (!s || s.type === 'disambiguation') return null;
  const text = (s.extract ?? '').trim();
  const url = s.content_urls?.desktop?.page;
  if (!text || !url || !url.startsWith('https://')) return null;
  const thumb = s.thumbnail?.source;
  return {
    lang,
    text: text.length > 700 ? `${text.slice(0, 697).replace(/\s+\S*$/, '')}…` : text,
    url,
    thumbnail: thumb && thumb.startsWith('https://upload.wikimedia.org/') ? thumb : null,
  };
}

/** A Commons file as a sized thumbnail on upload.wikimedia.org. */
export function commonsThumbUrl(file: string, width = 640): string {
  const name = file.replace(/^File:/i, '').replace(/ /g, '_');
  const hash = createHash('md5').update(name).digest('hex');
  const encoded = encodeURIComponent(name);
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash[0]}/${hash.slice(0, 2)}/${encoded}/${width}px-${encoded}`;
}

export function commonsPageUrl(file: string): string {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/^File:/i, '').replace(/ /g, '_'))}`;
}

/** The Wikipedia edition for each country's language. */
export const COUNTRY_WIKI_LANG: Record<string, string> = {
  Albania: 'sq',
  Kosovo: 'sq',
  'North Macedonia': 'mk',
  Serbia: 'sr',
  Montenegro: 'sr',
  'Bosnia and Herzegovina': 'bs',
  Croatia: 'hr',
  Greece: 'el',
  Bulgaria: 'bg',
  Romania: 'ro',
};
