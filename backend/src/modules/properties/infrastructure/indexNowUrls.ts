/**
 * Which URLs to announce when a listing changes: the listing's page in every
 * language, and the country and city landing pages whose counts and prices
 * it feeds. Pure, so it is tested without a database or network.
 */
import { SUPPORTED_LANG_CODES } from '../../../config/ogConstants';
import { canonicalCity } from '../../../shared/places/location';
import { countryByStoredName, isPlaceSlug, marketPagePath, placeSlug, type MarketDeal } from '../../../shared/places/marketPlaces';

export interface ChangedListing {
  /** The encoded id the site uses in URLs. */
  encodedId: string;
  listingType?: string | null;
  country?: string | null;
  city?: string | null;
}

/** /{lang}/property/{id} in every language. */
export const listingUrls = (encodedId: string, baseUrl: string): string[] =>
  SUPPORTED_LANG_CODES.map((lang) => `${baseUrl}/${lang}/property/${encodeURIComponent(encodedId)}`);

/** The country and city market pages (English) a listing appears on, if it is in one of our countries. */
export const marketUrlsFor = (listing: Omit<ChangedListing, 'encodedId'>, baseUrl: string): string[] => {
  const country = listing.country ? countryByStoredName(listing.country) : undefined;
  if (!country) return [];
  const deal: MarketDeal = listing.listingType === 'rent' ? 'rent' : 'sale';
  const urls = [`${baseUrl}/en${marketPagePath(deal, country.slug)}`];
  const cityName = listing.city?.trim();
  if (cityName) {
    const slug = placeSlug(canonicalCity(cityName) ?? cityName);
    if (isPlaceSlug(slug)) urls.push(`${baseUrl}/en${marketPagePath(deal, country.slug, slug)}`);
  }
  return urls;
};

export const urlsForChangedListing = (listing: ChangedListing, baseUrl: string): string[] => [
  ...listingUrls(listing.encodedId, baseUrl),
  ...marketUrlsFor(listing, baseUrl),
];
