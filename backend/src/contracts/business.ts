/**
 * Business Directory listings as the API sends and accepts them: the value
 * lists the schema enforces and the directory offers, the listing, a page of
 * them, the category summary and the create body. See README.md.
 */

/** Business categories relevant to the real estate sector ("other" lets the owner name their own). */
export const BUSINESS_CATEGORIES = [
  'construction',
  'renovation',
  'cleaning',
  'moving',
  'interior_design',
  'architecture',
  'plumbing',
  'electrical',
  'landscaping',
  'security',
  'real_estate_law',
  'insurance',
  'home_inspection',
  'pest_control',
  'painting',
  'roofing',
  'hvac',
  'furniture',
  'appliances',
  'other',
] as const;
export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

/** A company, or a person offering their services. Not a property listing's sale/rent. */
export const BUSINESS_LISTING_TYPES = ['business', 'individual'] as const;
export type BusinessListingType = (typeof BUSINESS_LISTING_TYPES)[number];

export const BUSINESS_PRICE_RANGES = ['$', '$$', '$$$'] as const;
export type BusinessPriceRange = (typeof BUSINESS_PRICE_RANGES)[number];

export const BUSINESS_PAYMENT_METHODS = [
  'cash', 'credit_card', 'debit_card', 'bank_transfer',
  'paypal', 'crypto', 'invoice',
] as const;
export type BusinessPaymentMethod = (typeof BUSINESS_PAYMENT_METHODS)[number];

/** A plain object type (not an interface), so it still fits a `Record<string, string>`. */
export type BusinessSocialMediaDTO = {
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  tiktok?: string;
};

/** A plain object type (not an interface), so it still fits a `Record<string, string>`. */
export type BusinessWeekHoursDTO = {
  monday?: string;
  tuesday?: string;
  wednesday?: string;
  thursday?: string;
  friday?: string;
  saturday?: string;
  sunday?: string;
};

/** A directory listing (`GET /api/business-listings/:id`, and each row of a page). */
export interface BusinessListingDTO {
  id: string;
  owner: {
    id?: string;
    name?: string;
    avatarUrl?: string;
  };
  listingType: BusinessListingType;
  name: string;
  slug: string;
  description?: string;
  category: BusinessCategory;
  customCategory?: string;
  services: string[];
  contactPhone: string;
  contactEmail?: string;
  website?: string;
  address?: string;
  city: string;
  country: string;
  latitude?: number;
  longitude?: number;
  logoUrl?: string;
  bannerUrl?: string;
  bannerPosition?: number;
  whatsapp?: string;
  viber?: string;
  languages?: string[];
  yearEstablished?: number;
  licenseNumber?: string;
  serviceAreas?: string[];
  priceRange?: BusinessPriceRange;
  paymentMethods?: BusinessPaymentMethod[];
  socialMedia?: BusinessSocialMediaDTO;
  businessHours?: BusinessWeekHoursDTO;
  isActive: boolean;
  isVerified: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

/** `GET /api/business-listings`. */
export interface BusinessListingsPageDTO {
  listings: BusinessListingDTO[];
  total: number;
  /** Among everything that matches, not only this page. */
  counts?: { businesses: number; individuals: number; categories: number };
  page: number;
  totalPages: number;
}

/** Categories in use: built-in counts, and the names owners gave "other" (merged spellings). */
export interface BusinessCategorySummaryDTO {
  /** Built-in categories with active listings ("other" counts only those without a name of their own). */
  categories: { key: string; count: number }[];
  /** The names owners typed for "other", merged regardless of case and spacing, busiest first. */
  custom: { name: string; count: number }[];
}

/** The create body (`POST /api/business-listings`); an update sends part of it. */
export interface CreateBusinessListingDTO {
  listingType?: BusinessListingType;
  name: string;
  description?: string;
  category: BusinessCategory;
  customCategory?: string;
  services?: string[];
  contactPhone: string;
  contactEmail?: string;
  website?: string;
  address?: string;
  city: string;
  country: string;
  latitude?: number;
  longitude?: number;
  whatsapp?: string;
  viber?: string;
  languages?: string[];
  yearEstablished?: number;
  licenseNumber?: string;
  serviceAreas?: string[];
  priceRange?: BusinessPriceRange;
  paymentMethods?: BusinessPaymentMethod[];
  socialMedia?: BusinessSocialMediaDTO;
  businessHours?: Record<string, string>;
}
