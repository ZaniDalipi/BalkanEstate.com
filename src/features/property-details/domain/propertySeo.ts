import type { Property } from '@/src/shared/types';
import type { Message } from './message';

export interface SeoLabels {
  /** "Rent" or "Sale", translated. */
  listingAction: string;
  /** "/mo", translated. */
  perMonth: string;
}

export interface PropertySeoText {
  title: string | Message;
  /** The description's opening, then a slice of the listing's own text. */
  description: string | Message;
  descriptionSuffix: string;
  /** Imported (another site's content) or off-market listings stay out of search indexes. */
  noindex: boolean;
  /** No ads next to another site's content. */
  showAds: boolean;
}

/**
 * The listing page's title and description for search results. A shop or garage has no
 * bedrooms, and imported listings often lack an area or a place, so the text leads with
 * what the listing has rather than printing "undefined bedroom" or "0m²".
 */
export function propertySeoText(property: Property, labels: SeoLabels): PropertySeoText {
  const typeLabel = property.propertyType
    ? property.propertyType.charAt(0).toUpperCase() + property.propertyType.slice(1)
    : 'Property';
  const isRental = property.listingType === 'rent';
  const { listingAction } = labels;
  const priceStr = `€${property.price?.toLocaleString()}${isRental ? labels.perMonth : ''}`;
  const beds = property.beds ?? 0;
  const baths = property.baths ?? 0;
  const bedsPrefix = beds > 0 ? `${beds}-Bed ` : '';
  const roomsSentence = beds > 0 || baths > 0 ? `${beds} bedroom, ${baths} bathroom ` : '';
  const type = property.propertyType || 'property';
  const sqft = property.sqft ?? 0;

  const title: string | Message = property.title
    ? `${property.title} – ${property.city}, ${property.country}`
    : {
        key: 'property:seo.title',
        values: {
          beds, type: typeLabel, listingAction, city: property.city, country: property.country,
          price: property.price?.toLocaleString(),
          defaultValue: `${bedsPrefix}${typeLabel} for ${listingAction} in ${property.city}, ${property.country} - ${priceStr}`,
        },
      };

  const location = [property.city, property.country].filter(Boolean).join(', ');
  const hasFullFacts = sqft > 0 && !!property.city && !!property.country;
  const description: string | Message = hasFullFacts
    ? {
        key: 'property:seo.description',
        values: {
          beds, baths, type, listingAction, city: property.city, country: property.country, sqft: property.sqft,
          price: property.price?.toLocaleString(),
          defaultValue: `${roomsSentence}${type} for ${listingAction} in ${property.city}, ${property.country}. ${property.sqft}m² for ${priceStr}.`,
        },
      }
    : [
        `${roomsSentence}${type} for ${listingAction}${location ? ` in ${location}` : ''}`,
        sqft > 0 ? `${property.sqft} m²` : '',
        (property.price ?? 0) > 0 && !property.isNegotiable ? priceStr : '',
      ].filter(Boolean).join(' · ') + '.';

  const isImported = !!property.source;
  return {
    title,
    description,
    descriptionSuffix: property.description ? ` ${property.description.slice(0, 120)}` : '',
    noindex: isImported || (!!property.status && property.status !== 'active'),
    showAds: !isImported,
  };
}
