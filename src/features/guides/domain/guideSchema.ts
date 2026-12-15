/** Structured data and descriptions for the guide pages. Pure. */

/** What the builders need from a guide (see data/countryGuides.js for the full shape). */
export interface GuideSummary {
  country: string;
  foreignBuy: string;
  sources: { name: string; url?: string }[];
}

/** Search engines cut descriptions; 300 characters keeps the whole first sentence. */
export const MAX_DESCRIPTION_LENGTH = 300;

export const guideDescription = (title: string, guide: GuideSummary): string =>
  `${title}: foreign ownership rules, taxes, residency, the legal steps and the official registry to check. ${guide.foreignBuy}.`.slice(0, MAX_DESCRIPTION_LENGTH);

/** The guide index as a schema.org CollectionPage listing every country guide. */
export function guidesIndexJsonLd(guides: { country: string }[], lastUpdated: string, origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Property Buying Guides - Balkans',
    description: 'How buying property works in 10 Balkan countries.',
    dateModified: lastUpdated,
    publisher: { '@id': `${origin}/#organization` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: guides.length,
      itemListElement: guides.map((guide, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `How to Buy Property in ${guide.country}`,
      })),
    },
  };
}

/** One country guide as a schema.org Article citing its official sources. */
export function guideArticleJsonLd(guide: GuideSummary, title: string, lastUpdated: string, origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    about: { '@type': 'Country', name: guide.country },
    dateModified: lastUpdated,
    author: { '@id': `${origin}/#organization` },
    publisher: { '@id': `${origin}/#organization` },
    citation: guide.sources.filter((s) => s.url).map((s) => s.url),
  };
}
