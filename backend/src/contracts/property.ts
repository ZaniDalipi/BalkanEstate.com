/**
 * Listings as the API sends and stores them: the value lists the Property
 * schema enforces (shared with the web app's pickers and filters, which add
 * their own 'any'), the populated seller, and the listing's core fields.
 * See README.md.
 */

/** Every property type a listing may be filed under, in the order pickers show them. */
export const PROPERTY_TYPES = [
  'house', 'apartment', 'villa', 'luxury-villa', 'commercial', 'parking', 'land', 'other',
] as const;
export type PropertyType = typeof PROPERTY_TYPES[number];

/** The room or area a listing photo shows, in the order the tag picker shows them. */
export const PROPERTY_IMAGE_TAGS = [
  'exterior', 'living_room', 'kitchen', 'dining_room', 'bedroom', 'kids_room',
  'bathroom', 'wc', 'hallway', 'office', 'laundry', 'storage', 'balcony',
  'terrace', 'garden', 'pool', 'garage', 'basement', 'attic', 'view', 'other',
] as const;
export type PropertyImageTag = typeof PROPERTY_IMAGE_TAGS[number];

export const LISTING_TYPES = ['sale', 'rent'] as const;
export type ListingType = typeof LISTING_TYPES[number];

export const PROPERTY_STATUSES = ['active', 'pending', 'sold', 'rented', 'draft'] as const;
export type PropertyStatus = typeof PROPERTY_STATUSES[number];

export const RENT_PERIODS = ['monthly', 'weekly', 'daily'] as const;
export type RentPeriod = typeof RENT_PERIODS[number];

/** The role a listing was posted as. */
export const LISTING_ROLES = ['private_seller', 'agent', 'external'] as const;
export type ListingRole = typeof LISTING_ROLES[number];

export const PROMOTION_TIERS = ['standard', 'featured', 'highlight', 'premium'] as const;
export type PromotionTier = typeof PROMOTION_TIERS[number];

/** Whether the building exists today, or is still going up. Absent = 'ready'. */
export const CONSTRUCTION_STATUSES = ['ready', 'under-construction'] as const;
export type ConstructionStatus = typeof CONSTRUCTION_STATUSES[number];

export const PARKING_TYPES = ['garage', 'underground', 'covered', 'outdoor'] as const;
export type ParkingType = typeof PARKING_TYPES[number];

/** Named outdoor and extra spaces (balconies, terraces, basement rooms, parking spots). */
export const SPACE_ITEM_KINDS = ['balcony', 'terrace', 'basement', 'parking'] as const;
export type SpaceItemKind = typeof SPACE_ITEM_KINDS[number];

export const FURNISHINGS = ['furnished', 'semi-furnished', 'unfurnished'] as const;
export type Furnishing = typeof FURNISHINGS[number];

export const HEATING_TYPES = ['central', 'electric', 'gas', 'oil', 'heat-pump', 'solar', 'wood', 'none'] as const;
export type Heating = typeof HEATING_TYPES[number];

export const PROPERTY_CONDITIONS = ['new', 'excellent', 'good', 'fair', 'needs-renovation'] as const;
export type Condition = typeof PROPERTY_CONDITIONS[number];

export const VIEW_TYPES = ['sea', 'mountain', 'city', 'park', 'garden', 'street'] as const;
export type View = typeof VIEW_TYPES[number];

export const ENERGY_RATINGS = ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export type Energy = typeof ENERGY_RATINGS[number];

/** The compass direction the property faces. */
export const ORIENTATIONS = ['north', 'south', 'east', 'west', 'northEast', 'northWest', 'southEast', 'southWest'] as const;
export type Facing = typeof ORIENTATIONS[number];

export const GENERATED_VIDEO_FORMATS = ['vertical', 'horizontal', 'square'] as const;
export type GeneratedVideoFormat = typeof GENERATED_VIDEO_FORMATS[number];

/** Where on the floor plan a photo was taken from: x/y in % of the plan, angle in degrees clockwise from up. */
export interface FloorplanSpotDTO {
  x: number;
  y: number;
  angle: number;
  /** Index into the listing's floor plans (0 = first floor plan). */
  floor?: number;
}

export interface PropertyImageDTO {
  url: string;
  /** 'other' when the seller chose none (the schema's default). */
  tag: PropertyImageTag;
  floorplanSpot?: FloorplanSpotDTO;
}

/** The seller as the API populates it on a listing (`sellerId`). */
export interface PropertySellerDTO {
  id?: string;
  _id?: string;
  name?: string;
  phone?: string;
  /** The account's role ('agent', 'private_seller', ...). */
  role?: string;
  avatarUrl?: string;
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
  agencyName?: string;
  agencyLogo?: string;
  agencyId?: string;
  agentId?: string;
}

/**
 * A listing's core fields, as every listing endpoint sends them. The full
 * listing has many more (rooms, areas, rental terms, promotion, media), which
 * the web app's `Property` still describes on its own. Endpoints send
 * different selections, so every field may be missing.
 */
export interface PropertyCoreDTO {
  _id?: string;
  /** The public (obfuscated) id. */
  id?: string;
  title?: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  lat?: number;
  lng?: number;
  price?: number;
  /** "By negotiation": the price may then be 0. */
  isNegotiable?: boolean;
  listingType?: ListingType;
  rentPeriod?: RentPeriod;
  status?: PropertyStatus;
  propertyType?: PropertyType;
  beds?: number;
  baths?: number;
  livingRooms?: number;
  sqft?: number;
  yearBuilt?: number;
  floorNumber?: number;
  totalFloors?: number;
  parking?: number;
  imageUrl?: string;
  images?: PropertyImageDTO[];
  floorPlanUrl?: string;
  hasVirtualTour360?: boolean;
  amenities?: string[];
  specialFeatures?: string[];
  /** Imported listings: the feed and the original page. */
  source?: string;
  sourceUrl?: string;
  /** ISO dates. */
  createdAt?: string;
  updatedAt?: string;
  lastRenewed?: string;
  sellerId?: PropertySellerDTO | string | null;
}
