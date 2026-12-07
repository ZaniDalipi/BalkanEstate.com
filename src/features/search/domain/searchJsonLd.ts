import type { Property } from '@/src/shared/types';

/** A listing's name when it has no title: "2-Bed apartment in Tirana, Albania". */
export const listingName = (p: Property): string =>
    p.title || `${p.beds ? p.beds + '-Bed ' : ''}${p.propertyType || 'Property'} in ${p.city}, ${p.country}`;

/**
 * The search results as schema.org ItemList JSON-LD (the first 20 listings),
 * which lets Google show them as a carousel. `slugOf` builds each listing's
 * /property/ path segment.
 */
export function searchItemList(
    properties: Property[],
    page: { name: string; description: string; origin: string; search: string },
    slugOf: (p: Property) => string,
) {
    return {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: page.name,
        description: page.description,
        url: `${page.origin}/search${page.search}`,
        numberOfItems: properties.length,
        itemListElement: properties.slice(0, 20).map((p, i) => {
            const url = `${page.origin}/property/${slugOf(p)}`;
            return {
                '@type': 'ListItem',
                position: i + 1,
                url,
                name: listingName(p),
                ...(p.imageUrl && { image: p.imageUrl }),
                item: {
                    '@type': 'RealEstateListing',
                    name: listingName(p),
                    url,
                    ...(p.imageUrl && { image: p.imageUrl }),
                    ...(p.price && {
                        offers: {
                            '@type': 'Offer',
                            price: p.price,
                            priceCurrency: p.currency || 'EUR',
                            availability: 'https://schema.org/InStock',
                        },
                    }),
                    ...(p.beds && { numberOfBedrooms: p.beds }),
                    ...(p.baths && { numberOfBathroomsTotal: p.baths }),
                    ...(p.sqft && {
                        floorSize: { '@type': 'QuantitativeValue', value: p.sqft, unitCode: 'MTK', unitText: 'm²' },
                    }),
                    address: { '@type': 'PostalAddress', addressLocality: p.city, addressCountry: p.country },
                },
            };
        }),
    };
}
