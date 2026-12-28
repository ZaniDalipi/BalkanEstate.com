import type { SpaceItem } from '@/shared/property/spaceItems';
import type { ParkingType } from '@/shared/property/typeAttributes';
// Property domain types

import { UserRole } from './user.types';

// The construction state of a listing is a domain rule (with a write-side
// validator and a read-side resolver), so it is defined once next to those and
// re-exported here for the many `@/types` consumers.
export type { ConstructionStatus } from '@/shared/property/construction';
import type { ConstructionStatus } from '@/shared/property/construction';

export type PropertyStatus = 'active' | 'pending' | 'sold' | 'rented' | 'draft';
export type ListingType = 'sale' | 'rent';
export type RentPeriod = 'monthly' | 'weekly' | 'daily';
/**
 * The room/area tags a listing photo may carry, in the order the tag picker
 * shows them. Mirrors `PROPERTY_IMAGE_TAGS` in
 * `backend/src/config/propertyImageTags.ts` (the Mongoose enum).
 */
export const PROPERTY_IMAGE_TAGS = [
  'exterior', 'living_room', 'kitchen', 'dining_room', 'bedroom', 'kids_room',
  'bathroom', 'wc', 'hallway', 'office', 'laundry', 'storage', 'balcony',
  'terrace', 'garden', 'pool', 'garage', 'basement', 'attic', 'view', 'other',
] as const;
export type PropertyImageTag = (typeof PROPERTY_IMAGE_TAGS)[number];
/**
 * Every property type a listing may be filed under, in the order pickers show
 * them. Declared as a tuple so the union below can never drift from the list
 * the UI, the filters and the backend enum are built from.
 */
export const PROPERTY_TYPES = [
  'house',
  'apartment',
  'villa',
  'luxury-villa',
  'commercial',
  'parking',
  'land',
  'other',
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

/** The same list plus the wildcard search filters use for "no preference". */
export const PROPERTY_TYPE_FILTERS = ['any', ...PROPERTY_TYPES] as const;

export type PropertyTypeFilter = (typeof PROPERTY_TYPE_FILTERS)[number];

/** Narrowing guard for values arriving from the API, a URL or a form. */
export const isPropertyType = (value: unknown): value is PropertyType =>
  typeof value === 'string' && (PROPERTY_TYPES as readonly string[]).includes(value);

export const isPropertyTypeFilter = (value: unknown): value is PropertyTypeFilter =>
  typeof value === 'string' && (PROPERTY_TYPE_FILTERS as readonly string[]).includes(value);
export type FurnishingStatus = 'any' | 'furnished' | 'semi-furnished' | 'unfurnished';
export type HeatingType = 'any' | 'central' | 'electric' | 'gas' | 'oil' | 'heat-pump' | 'solar' | 'wood' | 'none';
export type PropertyCondition = 'any' | 'new' | 'excellent' | 'good' | 'fair' | 'needs-renovation';
export type ViewType = 'any' | 'sea' | 'mountain' | 'city' | 'park' | 'garden' | 'street';
export type EnergyRating = 'any' | 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type Orientation = 'any' | 'north' | 'south' | 'east' | 'west' | 'northEast' | 'northWest' | 'southEast' | 'southWest';
export type PropertyPromotionTier = 'standard' | 'featured' | 'highlight' | 'premium';

/**
 * Where on the floor plan a photo was taken from, and which way the camera
 * faced. x/y are percentages of the floor plan image (0–100, origin top-left);
 * angle is degrees clockwise from "up" on the plan (0–359).
 */
export interface FloorplanSpot {
  x: number;
  y: number;
  angle: number;
  /** Index into the listing's floor plans (0 = first floor plan). */
  floor?: number;
}

/** One floor's plan (Floor 1, Floor 2, Attic…). */
export interface FloorplanLevel {
  url: string;
  /** Storage key of an uploaded plan; the server needs it to know the file is in use. */
  publicId?: string;
  label?: string;
}

/** One uploaded 360° picture (a whole sphere, twice as wide as high) of a home. */
export interface TourRoom {
  id: string;
  kind: PropertyImageTag;
  /** The owner's own name for it; else the kind's name is shown. */
  name?: string;
  url: string;
  /** Storage key; only the owner's forms need it. */
  publicId?: string;
  width: number;
  height: number;
  /** Where the camera stood on a floor plan; `angle` is where the middle of the picture faces. */
  spot?: FloorplanSpot;
}

export interface PropertyImage {
  url: string;
  tag: PropertyImageTag;
  /** Camera position on the floor plan, when the seller marked it. */
  floorplanSpot?: FloorplanSpot;
}

export interface Seller {
  type: 'agent' | 'private';
  name: string;
  avatarUrl?: string;
  /** DiceBear customisation JSON (the avatar the seller built in their profile). */
  avatarOptions?: string;
  /** Steers the generated fallback avatar when the seller never customised one. */
  gender?: 'male' | 'female' | 'other';
  phone: string;
  agencyName?: string;
  agencyLogo?: string;
  agencyId?: string;
  agentId?: string;
}

// Price interval for time-based pricing
export interface PriceInterval {
  price: number;
  startDate: number; // Unix timestamp
  endDate?: number; // Unix timestamp, undefined means ongoing
  label?: string; // Optional label like "Summer Sale", "Holiday Special"
}

export interface RentalHistoryEntry {
  _id: string;
  startDate: number; // Unix timestamp
  endDate: number; // Unix timestamp
  monthlyRent: number;
  tenantName?: string;
  notes?: string;
}

export interface PriceHistoryEntry {
  id: string;
  propertyId: string;
  price: number;
  previousPrice?: number;
  changeType: 'initial' | 'increase' | 'decrease';
  percentageChange?: number;
  changedAt: string; // ISO date string from backend
}

export interface PropertyPriceHistoryResponse {
  history: PriceHistoryEntry[];
  currentPrice: number;
  originalPrice?: number;
  priceReducedAt?: string;
  priceIntervals: PriceInterval[];
  sqft?: number;
  createdAt?: string;
  listingType?: string;
  rentPeriod?: RentPeriod;
  status?: string;
}

/**
 * Optional: the home is sold at an auction held elsewhere (bank, notary,
 * auction house). Dates are ISO strings. Lists carry only startsAt, endsAt,
 * mode and startingPrice.
 */
export interface ListingAuction {
  startsAt: string;
  endsAt?: string;
  mode: 'online' | 'in_person';
  startingPrice?: number;
  location?: string;
  url?: string;
  depositNote?: string;
}

export interface Property {
  id: string;
  propertyId?: string; // Custom property ID assigned by agency/agent
  title?: string;
  sellerId: string;
  /** The signed-in person published it; said by the server when one listing is opened. */
  isMine?: boolean;
  listingType: ListingType;
  status: PropertyStatus;
  soldAt?: number;
  rentedAt?: number;
  price: number;
  isNegotiable?: boolean; // When true, price is "By Negotiation" (price field can be 0)
  // Price discount fields
  originalPrice?: number; // Original price before discount
  priceReducedAt?: number; // Timestamp when price was reduced
  priceIntervals?: PriceInterval[]; // Time-based pricing intervals
  address: string;
  city: string;
  country: string;
  // Present only on the types described by them — a plot of land carries no
  // bedroom count at all, and a garage no living rooms. See `typeAttributes`.
  beds?: number;
  baths?: number;
  livingRooms?: number;
  sqft: number;
  /**
   * The year the building was finished. On an under-construction listing this
   * mirrors `expectedCompletionYear` (see `constructionStatus`) so year-based
   * sorting and filtering keep working — it is never *displayed* as a year
   * built, because the building does not exist yet.
   */
  yearBuilt: number;
  /** Absent on every listing written before the feature — read it through
   *  `resolveConstruction`, which treats anything unrecognised as 'ready'. */
  constructionStatus?: ConstructionStatus;
  /**
   * Only meaningful when `constructionStatus` is 'under-construction'.
   * `null` is an explicit "no handover date" — the write path sends it so a
   * cleared year actually clears (an absent field means "unchanged").
   */
  expectedCompletionYear?: number | null;
  parking?: number;
  description: string;
  specialFeatures: string[];
  materials: string[];
  amenities: string[];
  tourUrl?: string;
  virtualTour360Url?: string;
  /** A link or uploaded rooms (the server works it out). */
  hasVirtualTour360?: boolean;
  /** The home's own 360° rooms; only on the listing's page and in its editor. */
  tourRooms?: TourRoom[];
  videoUrl?: string; // URL for embedded video (YouTube, TikTok, Instagram, Vimeo, etc.)
  // Generated video fields (auto-generated property showcase video)
  generatedVideoUrl?: string; // URL for the auto-generated property video
  generatedVideoPublicId?: string; // storage key for the generated video
  generatedVideoFormat?: 'vertical' | 'horizontal' | 'square'; // Video format
  generatedVideoDuration?: number; // Duration in seconds
  hasGeneratedVideo?: boolean; // Flag indicating if generated video is available
  imageUrl: string;
  images?: PropertyImage[];
  lat: number;
  lng: number;
  seller: Seller;
  propertyType: PropertyType;
  /** Commercial: how much of the floor area is open plan. */
  openPlanArea?: number;
  /** Villa / luxury villa: the plot the building stands on, in m². */
  landArea?: number;
  /** Villa / luxury villa: how much of that plot is built over, in m². */
  buildingArea?: number;
  /** Apartment: floor area including its share of walls and common parts, in m². */
  grossArea?: number;
  /** Apartment: the floor area actually walked on, in m². */
  netArea?: number;
  /** Parking: how the space is arranged. Absent on every other type. */
  parkingType?: ParkingType;
  /** Homes: hallways / corridors. */
  hallways?: number;
  /** Homes: balconies, and their combined area in m². */
  balconies?: number;
  balconyArea?: number;
  /** Homes and premises: terraces, and their combined area in m². */
  terraces?: number;
  terraceArea?: number;
  /** Homes and premises: basement / cellar rooms, and their combined area in m². */
  basementRooms?: number;
  basementArea?: number;
  /** Homes and premises: combined area of the included parking spots, in m². */
  parkingArea?: number;
  /** Each balcony, terrace, basement room and parking spot, optionally named. */
  spaceItems?: SpaceItem[];
  floorNumber?: number;
  totalFloors?: number;
  floorplanUrl?: string;
  /** Every floor's plan, in order. floorplanUrl mirrors the first for older readers. */
  floorplans?: FloorplanLevel[];
  createdAt?: number;
  lastRenewed?: number;
  views?: number;
  saves?: number;
  inquiries?: number;
  createdAsRole?: UserRole;
  createdByAgencyId?: string; // Direct reference to the Agency that listed this property
  // Advanced property features
  furnishing?: FurnishingStatus;
  heatingType?: HeatingType;
  condition?: PropertyCondition;
  viewType?: ViewType;
  energyRating?: EnergyRating;
  orientation?: Orientation;
  hasBalcony?: boolean;
  hasGarden?: boolean;
  hasElevator?: boolean;
  hasSecurity?: boolean;
  hasAirConditioning?: boolean;
  hasPool?: boolean;
  petsAllowed?: boolean;
  distanceToCenter?: number;
  distanceToSea?: number;
  distanceToSchool?: number;
  distanceToHospital?: number;
  // Promotion fields
  isPromoted?: boolean;
  promotionTier?: PropertyPromotionTier;
  promotionStartDate?: number;
  promotionEndDate?: number;
  hasUrgentBadge?: boolean;
  // Rental-specific fields
  rentPeriod?: RentPeriod;
  securityDeposit?: number;
  minimumLeaseDuration?: number;
  maximumLeaseDuration?: number;
  availableFrom?: number;
  utilitiesIncluded?: boolean;
  internetIncluded?: boolean;
  tenantRequirements?: string[];
  maxOccupants?: number;
  rentedUntil?: number;
  rentalHistory?: RentalHistoryEntry[];
  // Daily rental fields (short-stay / luxury villa)
  checkInTime?: string;
  checkOutTime?: string;
  cleaningFee?: number;
  cancellationPolicy?: 'flexible' | 'moderate' | 'strict' | 'non-refundable';
  breakfastIncluded?: boolean;
  towelsIncluded?: boolean;
  parkingIncluded?: boolean;
  // Visit/viewing availability
  visitAvailability?: VisitAvailability;
  // Currency
  currency?: string;
  // Computed price discount flag
  hasDiscount?: boolean;
  /** Next upcoming open house, only when the owner chose to host one. */
  nextOpenHouse?: { startsAt: string; endsAt: string };
  /** Optional auction details; `null` only when sending "remove the auction". */
  auction?: ListingAuction | null;
  /**
   * Create-only: open houses the seller optionally picked in the listing form.
   * Sent once with the new listing; never read back on the listing itself.
   */
  openHouses?: { startsAt: string; endsAt: string; note?: string; capacity?: number }[];
  // Alias fields (for component compatibility)
  bedrooms?: number;
  bathrooms?: number;
  size?: number;
  // Agent reference
  agentId?: string;
  // Universal-listings ingestion: present when this listing was imported from a third-party site.
  source?: string;
  sourceUrl?: string;
  sourceFetchedAt?: number;
}

export interface VisitAvailability {
  enabled: boolean;
  days: number[]; // 0=Sunday, 1=Monday, ..., 6=Saturday
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "18:00"
  slotDurationMinutes: number; // e.g. 30
  notes?: string;
}

export type SellerType = 'any' | 'agent' | 'private';

/**
 * Which listings a search shows by whether they have sold or been let:
 *   - 'available': still on the market (plus anything sold in the last day)
 *   - 'closed':    only homes that sold or are let — the street's price history
 *   - 'all':       both
 * Sold and rented share one value because the listing type already separates
 * the markets, and the villas page shows both markets at once.
 */
export type SaleStatusFilter = 'available' | 'closed' | 'all';

export interface Filters {
  query: string;
  country: string;
  listingType: 'any' | ListingType;
  minPrice: number | null;
  maxPrice: number | null;
  beds: number | null;
  baths: number | null;
  livingRooms: number | null;
  minSqft: number | null;
  maxSqft: number | null;
  sortBy: string;
  sellerType: SellerType;
  propertyType: PropertyTypeFilter;
  // Advanced filters
  minYearBuilt: number | null;
  maxYearBuilt: number | null;
  minParking: number | null;
  furnishing: FurnishingStatus;
  heatingType: HeatingType;
  condition: PropertyCondition;
  viewType: ViewType;
  energyRating: EnergyRating;
  hasBalcony: boolean | null;
  /** Absent on searches saved before it existed: read as null. */
  hasTerrace?: boolean | null;
  hasBasement?: boolean | null;
  hasGarden: boolean | null;
  hasElevator: boolean | null;
  hasSecurity: boolean | null;
  hasAirConditioning: boolean | null;
  hasPool: boolean | null;
  petsAllowed: boolean | null;
  minFloorNumber: number | null;
  maxFloorNumber: number | null;
  maxDistanceToCenter: number | null;
  maxDistanceToSea: number | null;
  maxDistanceToSchool: number | null;
  maxDistanceToHospital: number | null;
  amenities: string[];
  // Price discount filter
  has360Tour: boolean | null;
  hasDiscount: boolean | null;
  hasPriceIncrease: boolean | null;
  /** Optional: only listings with an upcoming open house. */
  hasOpenHouse?: boolean | null;
  /** Optional: an open house this weekend (the visitor's own weekend). */
  openHouseWeekend?: boolean | null;
  /** Optional: an open house from now until the end of this Sunday. */
  openHouseThisWeek?: boolean | null;
  /** Optional: only homes going to auction; `auctionWithinDays` narrows it. */
  hasAuction?: boolean | null;
  auctionWithinDays?: number | null;
  minPricePerSqm: number | null;
  maxPricePerSqm: number | null;
  maxDaysListed: number | null;
  /** Unset in filters saved before it existed; read as 'available'. */
  saleStatus?: SaleStatusFilter;
  /** Unset in filters saved before it existed; read as 'any'. */
  constructionStatus?: 'any' | ConstructionStatus;
  /** Minimum number of kitchens. Unset in filters saved before it existed. */
  minKitchens?: number | null;
  /** Leave out listings whose distance is unknown when a distance filter is set. Set by AI search. */
  requireKnownDistances?: boolean;
  /** Direction the property faces. Unset in filters saved before it existed; read as 'any'. */
  orientation?: Orientation;
  /** Most bedrooms; equal to `beds` for an exact count. Set by AI search; cleared when bedrooms are picked by hand. */
  maxBeds?: number | null;
}

export const initialFilters: Filters = {
  query: '',
  country: 'any',
  listingType: 'sale',
  minPrice: null,
  maxPrice: null,
  beds: null,
  baths: null,
  livingRooms: null,
  minSqft: null,
  maxSqft: null,
  sortBy: 'newest',
  sellerType: 'any',
  propertyType: 'any',
  minYearBuilt: null,
  maxYearBuilt: null,
  minParking: null,
  furnishing: 'any',
  heatingType: 'any',
  condition: 'any',
  viewType: 'any',
  energyRating: 'any',
  hasBalcony: null,
  hasTerrace: null,
  hasBasement: null,
  hasGarden: null,
  hasElevator: null,
  hasSecurity: null,
  hasAirConditioning: null,
  hasPool: null,
  petsAllowed: null,
  minFloorNumber: null,
  maxFloorNumber: null,
  maxDistanceToCenter: null,
  maxDistanceToSea: null,
  maxDistanceToSchool: null,
  maxDistanceToHospital: null,
  amenities: [],
  has360Tour: null,
  hasDiscount: null,
  hasPriceIncrease: null,
  hasOpenHouse: null,
  openHouseWeekend: null,
  openHouseThisWeek: null,
  hasAuction: null,
  auctionWithinDays: null,
  minPricePerSqm: null,
  maxPricePerSqm: null,
  maxDaysListed: null,
  saleStatus: 'available',
};
