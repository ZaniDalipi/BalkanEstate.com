/**
 * The official data sources Explore Cities cites, one entry per country.
 *
 * The only place these links live: every "Source" link on the site is read
 * from here. Every URL below was opened and checked on 2026-12-10 — when one
 * changes, re-check it in a browser before editing (see ARCHITECTURE.md →
 * "Official price sources").
 *
 * - `url` is the national statistics office's own page for property / dwelling
 *   prices (or its homepage where it publishes none).
 * - `bis` is set only where the BIS publishes a residential property price
 *   series for the country (BIS WS_SPP: BG, GR, HR, MK, RO, RS — not AL, BA,
 *   ME or XK). `fredSeriesId` is FRED's mirror of that series.
 */

export interface BisSeries {
  /** ISO 3166 alpha-2, the BIS REF_AREA code. */
  refArea: string;
  /** ISO 3166 alpha-3, as the existing BIS requests ask for it. */
  iso3: string;
  /** FRED mirror of the BIS nominal series, e.g. QRSN628BIS. */
  fredSeriesId: string;
}

export interface OfficialPriceSource {
  name: string;
  url: string;
  bis: BisSeries | null;
}

export const OFFICIAL_PRICE_SOURCES: Readonly<Record<string, OfficialPriceSource>> = {
  'North Macedonia': {
    name: 'State Statistical Office of North Macedonia + BIS',
    url: 'https://www.stat.gov.mk/OblastOpsto_en.aspx?id=20',
    bis: { refArea: 'MK', iso3: 'MKD', fredSeriesId: 'QMKN628BIS' },
  },
  Serbia: {
    name: 'Statistical Office of Serbia (RZS) + BIS',
    url: 'https://www.stat.gov.rs/en-us/oblasti/gradjevinarstvo/stanovi/',
    bis: { refArea: 'RS', iso3: 'SRB', fredSeriesId: 'QRSN628BIS' },
  },
  Croatia: {
    name: 'Croatian Bureau of Statistics (DZS) + BIS',
    url: 'https://podaci.dzs.hr/en/statistics/prices/',
    bis: { refArea: 'HR', iso3: 'HRV', fredSeriesId: 'QHRN628BIS' },
  },
  'Bosnia and Herzegovina': {
    name: 'Agency for Statistics of Bosnia and Herzegovina (BHAS)',
    url: 'https://bhas.gov.ba/Calendar/Category/17?lang=en',
    bis: null,
  },
  Greece: {
    // Greek residential property prices are compiled by the Bank of Greece and
    // published through the BIS; ELSTAT has no property price page.
    name: 'Bank of Greece residential property prices (via BIS)',
    url: 'https://fred.stlouisfed.org/series/QGRN628BIS',
    bis: { refArea: 'GR', iso3: 'GRC', fredSeriesId: 'QGRN628BIS' },
  },
  Bulgaria: {
    name: 'National Statistical Institute Bulgaria (NSI) + BIS',
    url: 'https://www.nsi.bg/en/statistical-data/90',
    bis: { refArea: 'BG', iso3: 'BGR', fredSeriesId: 'QBGN628BIS' },
  },
  Romania: {
    // insse.ro did not answer the 2026-12-10 check; the FRED link is what is shown.
    name: 'National Institute of Statistics Romania (INS) + BIS',
    url: 'https://insse.ro/cms/en',
    bis: { refArea: 'RO', iso3: 'ROU', fredSeriesId: 'QRON628BIS' },
  },
  Albania: {
    name: 'Institute of Statistics Albania (INSTAT)',
    url: 'https://www.instat.gov.al/en/',
    bis: null,
  },
  Montenegro: {
    name: 'Statistical Office of Montenegro (MONSTAT)',
    url: 'https://www.monstat.org/eng/page.php?id=320&page_id=320',
    bis: null,
  },
  Kosovo: {
    name: 'Kosovo Agency of Statistics (KAS)',
    url: 'https://ask.rks-gov.net/',
    bis: null,
  },
};

export function fredSeriesUrl(seriesId: string): string {
  return `https://fred.stlouisfed.org/series/${seriesId}`;
}

export function getOfficialPriceSource(country: string): OfficialPriceSource | null {
  return OFFICIAL_PRICE_SOURCES[country] ?? null;
}

/**
 * The link shown next to a country's price: the FRED series where the BIS
 * publishes one, otherwise the statistics office's page. Null for a country
 * we have no source for — never a dead "#" link.
 */
export function citedSourceUrl(country: string): string | null {
  const source = getOfficialPriceSource(country);
  if (!source) return null;
  return source.bis ? fredSeriesUrl(source.bis.fredSeriesId) : source.url;
}
