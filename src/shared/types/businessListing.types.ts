import {
  BUSINESS_CATEGORIES,
  BUSINESS_LISTING_TYPES,
  BUSINESS_PAYMENT_METHODS,
  BUSINESS_PRICE_RANGES,
} from '@/backend/src/contracts/business';
import type {
  BusinessCategory,
  BusinessCategorySummaryDTO,
  BusinessListingDTO,
  BusinessListingsPageDTO,
  BusinessListingType,
  BusinessPaymentMethod,
  BusinessPriceRange,
  CreateBusinessListingDTO,
} from '@/backend/src/contracts/business';

/** The value lists and shapes are the API contract's (`backend/src/contracts/business.ts`). */
export { BUSINESS_CATEGORIES };
export const LISTING_TYPES = BUSINESS_LISTING_TYPES;
export const PRICE_RANGES = BUSINESS_PRICE_RANGES;
export const PAYMENT_METHODS = BUSINESS_PAYMENT_METHODS;
export type { BusinessCategory };
export type ListingType = BusinessListingType;
export type PriceRange = BusinessPriceRange;
export type PaymentMethod = BusinessPaymentMethod;

export const BALKAN_LANGUAGES = [
  'Albanian', 'Bosnian', 'Bulgarian', 'Croatian', 'English',
  'German', 'Greek', 'Hungarian', 'Italian', 'Macedonian',
  'Montenegrin', 'Romanian', 'Serbian', 'Slovenian', 'Turkish',
  'French', 'Russian', 'Arabic',
] as const;

export type BusinessListing = BusinessListingDTO;

export interface BusinessListingFilters {
  category?: BusinessCategory;
  /** An owner-named category (category "other" + their own words), matched without case. */
  customCategory?: string;
  listingType?: ListingType;
  city?: string;
  country?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export type BusinessListingsResponse = BusinessListingsPageDTO;

export type CreateBusinessListingData = CreateBusinessListingDTO;

/** Categories in use: built-in counts, and the names owners gave "other" (merged spellings). */
export type BusinessCategorySummary = BusinessCategorySummaryDTO;
