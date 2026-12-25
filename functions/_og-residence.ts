/**
 * Link previews for a public residence page (/developments/:slug and
 * /:lang/developments/:slug). Crawlers get the residence's title, a one-line
 * availability summary, its description, and the share card the API draws:
 * the residence picture with every building outlined and labelled
 * (GET /api/og/residence/:slug/image.jpg, always 1200×630).
 */
import {
  API_BASE,
  FALLBACK_SHELL,
  SITE_NAME,
  breadcrumb,
  configureOgMedia,
  escapeHtml,
  fetchApi,
  isCrawler,
  isUsableSlug,
  notFoundPage,
  paragraphs,
  passThrough,
  respond,
  siteLinks,
  type PagesContext,
  type RenderedPage,
} from './_og-utils';
import { ROBOTS_INDEX, buildHead, pageUrl, plainText, renderPage, truncate } from '../scripts/lib/page-shell.mjs';
import type { DevelopmentBuildingDTO, DevelopmentDTO, UnitsSummaryDTO } from '../backend/src/contracts/residence';

/** What the page reads from `GET /developments/:slug`; any field may be missing. */
export interface ResidenceData {
  development?: Partial<Pick<DevelopmentDTO,
    'name' | 'slug' | 'city' | 'country' | 'address' | 'description' | 'lat' | 'lng' | 'coverImage' | 'amenities'>>;
  buildings?: Array<Partial<Pick<DevelopmentBuildingDTO, 'name'>> & { stats?: Partial<NonNullable<DevelopmentBuildingDTO['stats']>> }>;
  /** From GET /developments/:slug/units, when that call succeeded. */
  summary?: Partial<UnitsSummaryDTO>;
}

/**
 * schema.org data for the residence: an ApartmentComplex with its address and
 * map position, photo, number of homes (all and still free), amenities, and,
 * when prices are public, the range as an AggregateOffer.
 */
export function residenceJsonLd(data: ResidenceData, url: string, total: number, available: number): Record<string, unknown> {
  const dev = data.development ?? {};
  const about = plainText(dev.description);
  const s = data.summary;
  const hasGeo = typeof dev.lat === 'number' && typeof dev.lng === 'number' && Number.isFinite(dev.lat) && Number.isFinite(dev.lng);
  const amenities = (dev.amenities ?? []).filter((a) => typeof a === 'string' && a.trim()).slice(0, 40);
  const low = typeof s?.priceMin === 'number' && s.priceMin > 0 ? s.priceMin : undefined;
  const high = typeof s?.priceMax === 'number' && s.priceMax > 0 ? s.priceMax : low;
  return {
    '@context': 'https://schema.org',
    '@type': 'ApartmentComplex',
    name: dev.name?.trim() || 'New residence',
    url,
    ...(about ? { description: truncate(about, 500) } : {}),
    ...(dev.coverImage && /^https:\/\//.test(dev.coverImage) ? { image: dev.coverImage } : {}),
    ...(dev.city || dev.country
      ? { address: { '@type': 'PostalAddress', ...(dev.address ? { streetAddress: dev.address } : {}), addressLocality: dev.city, addressCountry: dev.country } }
      : {}),
    ...(hasGeo ? { geo: { '@type': 'GeoCoordinates', latitude: dev.lat, longitude: dev.lng } } : {}),
    ...(total ? { numberOfAccommodationUnits: total, numberOfAvailableAccommodationUnits: available } : {}),
    ...(amenities.length ? { amenityFeature: amenities.map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })) } : {}),
    ...(low
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: s?.currency || 'EUR',
            lowPrice: low,
            highPrice: high,
            ...(s?.available ? { offerCount: s.available } : {}),
            availability: available > 0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
          },
        }
      : {}),
  };
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

/** The share card's URL; the hour in `v` lets feeds pick up new availability. */
export function residenceCardUrl(slug: string, lang: string, now = Date.now()): string {
  return `${API_BASE}/og/residence/${encodeURIComponent(slug)}/image.jpg?lang=${encodeURIComponent(lang)}&v=${Math.floor(now / 3_600_000)}`;
}

export function buildResidencePage(data: ResidenceData, slug: string, lang = 'en'): RenderedPage {
  const dev = data.development ?? {};
  const name = dev.name?.trim() || 'New residence';
  const place = [dev.city, dev.country].filter(Boolean).join(', ');
  const path = `/developments/${encodeURIComponent(slug)}`;
  const buildings = data.buildings ?? [];
  const total = data.summary?.total ?? buildings.reduce((n, b) => n + (b.stats?.units ?? 0), 0);
  const available = data.summary?.available ?? buildings.reduce((n, b) => n + (b.stats?.available ?? 0), 0);

  const heading = place ? `${name} – New homes in ${place}` : `${name} – New homes`;
  const facts = [
    buildings.length ? `${buildings.length} building${buildings.length > 1 ? 's' : ''}` : '',
    total ? `${available} of ${total} homes available` : '',
  ].filter(Boolean).join(' · ');
  const about = plainText(dev.description);
  const description = truncate([facts, about].filter(Boolean).join(' — '), 300) || `Explore ${name} on ${SITE_NAME}.`;
  const crumbs = breadcrumb(lang, [{ name: 'Residences', path: '/developments' }, { name }]);

  const body = `<main id="prerendered-content">
      ${crumbs.html}
      <article>
        <h1>${escapeHtml(heading)}</h1>
        ${facts ? `<p>${escapeHtml(facts)}</p>` : ''}
        ${buildings.length ? `<ul>${buildings.map((b) => `<li>${escapeHtml(b.name ?? '')}${b.stats?.units ? ` – ${b.stats.available ?? 0} of ${b.stats.units} available` : ''}</li>`).join('')}</ul>` : ''}
        ${about ? `<section><h2>About ${escapeHtml(name)}</h2>${paragraphs(dev.description)}</section>` : ''}
      </article>
      ${siteLinks(lang)}
    </main>`;

  return {
    lang,
    head: buildHead({
      lang,
      path,
      title: `${heading} | ${SITE_NAME}`,
      description,
      robots: ROBOTS_INDEX,
      image: residenceCardUrl(slug, lang),
      imageSized: true,
      imageAlt: `${name}: the residence with its buildings marked`,
      ogType: 'website',
      jsonLd: [
        crumbs.jsonLd,
        residenceJsonLd(data, pageUrl(lang, path), total, available),
      ],
    }),
    body,
  };
}

export function buildResidenceOgHtml(data: ResidenceData, slug: string, lang = 'en'): string {
  return renderPage(FALLBACK_SHELL, buildResidencePage(data, slug, lang));
}

export async function handleResidenceOgRequest(context: PagesContext, slug: string, lang = 'en'): Promise<Response> {
  configureOgMedia(context.env);
  if (!isCrawler(context.request.headers.get('user-agent') || '')) return passThrough(context);
  if (!isUsableSlug(slug) || !SLUG.test(slug)) return passThrough(context);

  const result = await fetchApi<ResidenceData>(`${API_BASE}/developments/${encodeURIComponent(slug)}`);
  if (result.status === 'not-found') {
    return respond(context, notFoundPage(lang, 'Residence', '/developments', 'All residences'));
  }
  if (result.status === 'error' || !result.data.development?.name) return passThrough(context);
  // Prices are a bonus: the page is still served when this call fails.
  const units = await fetchApi<{ summary?: ResidenceData['summary'] }>(`${API_BASE}/developments/${encodeURIComponent(slug)}/units`);
  const summary = units.status === 'ok' ? units.data.summary : undefined;
  return respond(context, buildResidencePage({ ...result.data, summary }, slug, lang));
}
