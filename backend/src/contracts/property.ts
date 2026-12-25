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
 * A listing's core fields, as every listing endpoint sends them (the full
 * listing is `PropertyDTO` below). Endpoints send different selections, so
 * every field may be missing.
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

/**
 * A date on a listing: an ISO string as the API sends it, epoch ms from older
 * code paths, or a Date where a record is built in-process.
 */
export type ApiDate = string | number | Date;

/** One floor's plan (Floor 1, Floor 2, Attic…). */
export interface FloorplanLevelDTO {
  url: string;
  label?: string;
}

/** One balcony, terrace, basement room or parking spot. */
export interface SpaceItemDTO {
  kind: SpaceItemKind;
  /** The seller's own name; empty means "use the numbered default". */
  name?: string;
  /** This one's area in m²; absent when not given. */
  area?: number;
}

/** A price that applies for a while (a seasonal rate, a sale). */
export interface PriceIntervalDTO {
  price: number;
  /** Epoch ms. */
  startDate: number;
  /** Epoch ms; absent means ongoing. */
  endDate?: number;
  /** "Summer Sale", "Holiday Special". */
  label?: string;
}

export interface RentalHistoryEntryDTO {
  _id: string;
  /** Epoch ms. */
  startDate: number;
  /** Epoch ms. */
  endDate: number;
  monthlyRent: number;
  tenantName?: string;
  notes?: string;
}

/** When the seller takes viewings. */
export interface VisitAvailabilityDTO {
  enabled: boolean;
  /** 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** "09:00". */
  startTime: string;
  /** "18:00". */
  endTime: string;
  slotDurationMinutes: number;
  notes?: string;
}

export interface ListingAuctionDTO {
  startsAt: string;
  endsAt?: string;
  mode: 'online' | 'in_person';
  startingPrice?: number;
  location?: string;
  url?: string;
  depositNote?: string;
}

/**
 * The full listing as the listing endpoints send it: the core fields plus
 * rooms, areas, media, promotion, rental and short-stay terms. Dates may come
 * as strings or numbers (`ApiDate`); the web app maps them in
 * `transformBackendProperty`. Every field may be missing, as with the core.
 */
export interface PropertyDTO extends Omit<PropertyCoreDTO, 'createdAt' | 'lastRenewed'> {
  /** The role the listing was posted as ('agent', 'private_seller', …). */
  createdAsRole?: string;
  createdAt?: ApiDate;
  lastRenewed?: ApiDate;
  propertyId?: string; // Custom property ID assigned by agency/agent
  soldAt?: ApiDate;
  rentedAt?: ApiDate;
  // Price discount fields
  originalPrice?: number; // Original price before discount
  priceReducedAt?: ApiDate; // Timestamp when price was reduced
  priceIntervals?: PriceIntervalDTO[]; // Time-based pricing intervals
  kitchens?: number;
  diningRooms?: number;
  toilets?: number;
  storageRooms?: number;
  offices?: number;
  /** Absent on every listing written before the feature — read it through
   *  `resolveConstruction`, which treats anything unrecognised as 'ready'. */
  constructionStatus?: ConstructionStatus;
  /**
   * Only meaningful when `constructionStatus` is 'under-construction'.
   * `null` is an explicit "no handover date" — the write path sends it so a
   * cleared year actually clears (an absent field means "unchanged").
   */
  expectedCompletionYear?: number | null;
  materials?: string[];
  tourUrl?: string;
  virtualTour360Url?: string;
  videoUrl?: string; // URL for embedded video (YouTube, TikTok, Instagram, Vimeo, etc.)
  // Generated video fields (auto-generated property showcase video)
  generatedVideoUrl?: string; // URL for the auto-generated property video
  generatedVideoPublicId?: string; // storage key for the generated video
  generatedVideoFormat?: GeneratedVideoFormat; // Video format
  generatedVideoDuration?: number; // Duration in seconds
  hasGeneratedVideo?: boolean; // Flag indicating if generated video is available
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
  spaceItems?: SpaceItemDTO[];
  floorplanUrl?: string;
  /** Every floor's plan, in order. floorplanUrl mirrors the first for older readers. */
  floorplans?: FloorplanLevelDTO[];
  views?: number;
  saves?: number;
  inquiries?: number;
  createdByAgencyId?: string; // Direct reference to the Agency that listed this property
  // Advanced property features
  furnishing?: Furnishing;
  heatingType?: Heating;
  condition?: Condition;
  viewType?: View;
  energyRating?: Energy;
  orientation?: Facing;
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
  promotionTier?: PromotionTier;
  promotionStartDate?: ApiDate;
  promotionEndDate?: ApiDate;
  hasUrgentBadge?: boolean;
  securityDeposit?: number;
  minimumLeaseDuration?: number;
  maximumLeaseDuration?: number;
  availableFrom?: ApiDate;
  utilitiesIncluded?: boolean;
  internetIncluded?: boolean;
  tenantRequirements?: string[];
  maxOccupants?: number;
  rentedUntil?: ApiDate;
  rentalHistory?: RentalHistoryEntryDTO[];
  // Daily rental fields (short-stay / luxury villa)
  checkInTime?: string;
  checkOutTime?: string;
  cleaningFee?: number;
  cancellationPolicy?: 'flexible' | 'moderate' | 'strict' | 'non-refundable';
  breakfastIncluded?: boolean;
  towelsIncluded?: boolean;
  parkingIncluded?: boolean;
  // Visit/viewing availability
  visitAvailability?: VisitAvailabilityDTO;
  // Currency
  currency?: string;
  // Computed price discount flag
  hasDiscount?: boolean;
  /** Next upcoming open house, only when the owner chose to host one. */
  nextOpenHouse?: { startsAt: string; endsAt: string };
  /** Optional auction details; `null` only when sending "remove the auction". */
  auction?: ListingAuctionDTO | null;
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
  sourceFetchedAt?: ApiDate;
}
