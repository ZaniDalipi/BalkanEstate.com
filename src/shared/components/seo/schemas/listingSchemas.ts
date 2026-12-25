import type { SeoProperty } from '../seoTypes';
import { isoDateOrNow } from './schemaParts';

// Generate JSON-LD Schema for Property Listings
export function generatePropertySchema(
  property: SeoProperty | undefined,
  title: string,
  description: string,
  image: string,
  url: string,
  lang: string
) {
  if (!property) return {};

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: title,
    description: description,
    url: url,
    inLanguage: lang,
    image: property.images?.length ? property.images : [image],
    datePosted: isoDateOrNow(property.datePosted),
    ...(property.dateModified && {
      dateModified: new Date(property.dateModified).toISOString(),
    }),

    // Property Details
    ...(property.bedrooms && { numberOfBedrooms: property.bedrooms }),
    ...(property.bathrooms && { numberOfBathroomsTotal: property.bathrooms }),
    ...(property.sqft && {
      floorSize: {
        '@type': 'QuantitativeValue',
        value: property.sqft,
        unitCode: 'MTK', // Square meters (Balkan standard)
        unitText: 'm²'
      }
    }),

    // Price with Offer schema
    ...(property.price && {
      offers: {
        '@type': 'Offer',
        price: property.price,
        priceCurrency: property.currency || 'EUR',
        availability: 'https://schema.org/InStock',
        url: url,
        validFrom: isoDateOrNow(property.datePosted),
        // If price was reduced, include original price for price drop rich results
        ...(property.originalPrice && property.originalPrice > property.price && {
          priceSpecification: {
            '@type': 'PriceSpecification',
            price: property.price,
            priceCurrency: property.currency || 'EUR',
          },
        }),
      }
    }),

    // Location
    ...(property.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: property.address,
        addressLocality: property.city,
        addressCountry: property.country,
        addressRegion: property.city
      }
    }),

    // Geo Coordinates
    ...(property.latitude && property.longitude && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: property.latitude,
        longitude: property.longitude
      }
    }),

    // Property Type
    ...(property.propertyType && {
      '@type': ['RealEstateListing', getSchemaPropertyType(property.propertyType)]
    }),

    // Category for listing type
    ...(property.listingType && {
      category: property.listingType === 'rent' ? 'Rental' : 'For Sale'
    }),

    // Provider info
    provider: {
      '@type': 'Organization',
      name: 'BalkanEstateAI',
      url: 'https://balkanestateai.com'
    }
  };

  return schema;
}

// Generate VideoObject schema for properties with video/virtual tours
export function generateVideoSchema(
  property: SeoProperty | undefined,
  title: string,
  description: string,
  thumbnail: string,
  url: string,
  lang: string
) {
  if (!property) return {};

  const videoUrl = property.videoUrl || property.virtualTour360Url;
  if (!videoUrl) return {};

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    inLanguage: lang,
    name: `${title} - Property Tour`,
    description: `Virtual tour of ${description}`,
    thumbnailUrl: thumbnail,
    contentUrl: videoUrl,
    ...(property.virtualTour360Url && { embedUrl: property.virtualTour360Url }),
    uploadDate: isoDateOrNow(property.datePosted),
    potentialAction: {
      '@type': 'WatchAction',
      target: url,
    },
  };
}

// Map property types to Schema.org types
export function getSchemaPropertyType(type: string): string {
  const typeMap: Record<string, string> = {
    house: 'House',
    apartment: 'Apartment',
    villa: 'House',
    condo: 'Apartment',
    land: 'LandOrLot',
    commercial: 'CommercialBuilding',
    other: 'Residence'
  };
  return typeMap[type.toLowerCase()] || 'Residence';
}
