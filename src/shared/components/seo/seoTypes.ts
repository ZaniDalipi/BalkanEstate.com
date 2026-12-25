/** What a page tells SEO about itself. */
export interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  type?: 'website' | 'article' | 'product';
  noindex?: boolean;
  // Property-specific fields for rich snippets
  property?: {
    price?: number;
    originalPrice?: number;
    currency?: string;
    bedrooms?: number;
    bathrooms?: number;
    sqft?: number;
    address?: string;
    city?: string;
    country?: string;
    propertyType?: string;
    images?: string[];
    latitude?: number;
    longitude?: number;
    datePosted?: number | string;
    dateModified?: number | string;
    // Video/virtual tour for VideoObject schema
    videoUrl?: string;
    virtualTour360Url?: string;
    listingType?: 'sale' | 'rent';
  };
  // Agency-specific fields
  agency?: {
    name?: string;
    logo?: string;
    description?: string;
    address?: string;
    city?: string;
    country?: string;
    phone?: string;
    email?: string;
    rating?: number;
    totalReviews?: number;
    totalProperties?: number;
    totalAgents?: number;
    website?: string;
    yearsFounded?: number;
  };
  // Agent-specific fields for PersonSchema + AggregateRating
  agent?: {
    name?: string;
    image?: string;
    description?: string;
    phone?: string;
    email?: string;
    city?: string;
    country?: string;
    rating?: number;
    totalReviews?: number;
    activeListings?: number;
    propertiesSold?: number;
    specializations?: string[];
    languages?: string[];
    yearsOfExperience?: number;
    agencyName?: string;
    agencySlug?: string;
  };
  // Search results for ItemList schema (Zillow-style)
  searchResults?: Array<{
    id: string;
    title: string;
    url: string;
    image?: string;
    price?: number;
    currency?: string;
    city?: string;
    country?: string;
  }>;
  /**
   * Emit hreflang alternates (default true). Turn off for content that exists
   * in one language only, together with a canonical naming that language.
   */
  alternates?: boolean;
  /** Extra JSON-LD objects for this page (Article, CollectionPage, …). */
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export type SeoProperty = NonNullable<SEOProps['property']>;
export type SeoAgency = NonNullable<SEOProps['agency']>;
export type SeoAgent = NonNullable<SEOProps['agent']>;
export type SeoSearchResult = NonNullable<SEOProps['searchResults']>[number];
