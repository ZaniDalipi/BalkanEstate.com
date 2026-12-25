import { BASE_URL, DEFAULT_DESCRIPTION, SITE_NAME } from '../seoConfig';
import type { SeoSearchResult } from '../seoTypes';

// Generate ItemList schema for search results pages (like Zillow)
export function generateItemListSchema(
  results: SeoSearchResult[],
  title: string,
  description: string,
  url: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: title,
    description: description,
    url: url,
    numberOfItems: results.length,
    itemListElement: results.slice(0, 20).map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: item.url.startsWith('http') ? item.url : `${BASE_URL}${item.url}`,
      name: item.title,
      ...(item.image && { image: item.image }),
      ...(item.price && {
        item: {
          '@type': 'RealEstateListing',
          name: item.title,
          url: item.url.startsWith('http') ? item.url : `${BASE_URL}${item.url}`,
          ...(item.image && { image: item.image }),
          offers: {
            '@type': 'Offer',
            price: item.price,
            priceCurrency: item.currency || 'EUR',
            availability: 'https://schema.org/InStock',
          },
          ...(item.city && item.country && {
            address: {
              '@type': 'PostalAddress',
              addressLocality: item.city,
              addressCountry: item.country,
            }
          }),
        }
      }),
    })),
  };
}

// Generate Website-level JSON-LD Schema
export function generateWebsiteSchema(lang: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BASE_URL}/#website`,
    name: SITE_NAME,
    alternateName: ['Balkan Estate AI', 'BalkanEstate'],
    description: DEFAULT_DESCRIPTION,
    url: BASE_URL,
    inLanguage: lang,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${BASE_URL}/search?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${BASE_URL}/#organization`,
      name: SITE_NAME,
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/icons/icon-512x512.png`,
        width: 512,
        height: 512
      },
      sameAs: [
        'https://www.instagram.com/balkanestateai/',
        'https://www.tiktok.com/@balkanestateai',
        'https://facebook.com/balkanestateai',
        'https://www.producthunt.com/@balkanestateai',
      ]
    }
  };
}
