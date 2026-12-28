import mongoose, { Document, Schema } from 'mongoose';
import { clockMinutes, isOptionalClockTime, CLOCK_TIME_MESSAGE, MIN_SLOT_MINUTES, MAX_SLOT_MINUTES } from '../utils/clockTime';
import { PROPERTY_TYPES, type PropertyType } from '../config/propertyTypes';
import {
  PARKING_TYPES,
  TYPE_ATTRIBUTES,
  attributesForType,
  normalizeTypeAttributes,
  type ParkingType,
  type TypeAttribute,
} from '../config/typeAttributes';
import { resolveTotalArea } from '../config/propertyArea';
import { MAX_SPACE_ITEM_AREA, MAX_SPACE_NAME_LENGTH, SPACE_ITEM_KINDS, spaceItemsForType, type SpaceItem } from '../services/listingAttributes/spaceItems';
import { PROPERTY_IMAGE_TAGS, type PropertyImageTag } from '../config/propertyImageTags';
import {
  CONSTRUCTION_STATUSES,
  ConstructionStatus,
  normalizeConstructionFields,
} from '../utils/constructionStatus';
import { registerListingDevelopmentCleanup } from './hooks/listingDevelopmentCleanup';
import { registerSurroundingsWarmup } from './hooks/surroundingsWarmup';
import { MAX_ROOM_NAME, MAX_TOUR_ROOMS, TOUR_ROOM_KINDS, type TourRoom } from '../modules/virtualTours/domain/tourRooms';
import { webAddressRule } from '../shared/validation';

/**
 * Where on the floor plan a photo was taken, and which way the camera faced.
 * x/y are percentages of the floor plan image (origin top-left); angle is
 * degrees clockwise from "up" on the plan.
 */
export interface IFloorplanSpot {
  x: number;
  y: number;
  angle: number;
  /** Index into floorplans (0 = first floor plan). */
  floor?: number;
}

/** One floor's plan (Floor 1, Floor 2, Attic…). */
export interface IFloorplanLevel {
  url: string;
  publicId?: string;
  label?: string;
}

/** Most floor plans one listing can have. */
export const MAX_FLOORPLANS = 10;

export interface IPropertyAuction {
  startsAt: Date;
  endsAt?: Date;
  mode: 'online' | 'in_person';
  startingPrice?: number;
  location?: string;
  url?: string;
  depositNote?: string;
  reminderSentAt?: Date;
}

export interface IPropertyImage {
  url: string;
  publicId?: string; // storage key for image management and deletion (optional for backwards compatibility)
  tag: PropertyImageTag;
  floorplanSpot?: IFloorplanSpot;
}

const FloorplanSpotSchema = new Schema<IFloorplanSpot>(
  {
    x: { type: Number, required: true, min: 0, max: 100 },
    y: { type: Number, required: true, min: 0, max: 100 },
    angle: { type: Number, required: true, min: 0, max: 360 },
    floor: { type: Number, min: 0, max: MAX_FLOORPLANS - 1 },
  },
  { _id: false }
);

const TourRoomSchema = new Schema<TourRoom>(
  {
    id: { type: String, required: true },
    kind: { type: String, enum: TOUR_ROOM_KINDS, required: true },
    name: { type: String, trim: true, maxlength: MAX_ROOM_NAME },
    url: { type: String, required: true, maxlength: 2048 },
    publicId: { type: String },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    spot: { type: FloorplanSpotSchema, default: undefined },
  },
  { _id: false, id: false }
);

const FloorplanLevelSchema = new Schema<IFloorplanLevel>(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    label: { type: String, trim: true, maxlength: 40 },
  },
  { _id: false }
);

// Price interval for time-based pricing
export interface IPriceInterval {
  price: number;
  startDate: Date;
  endDate?: Date;
  label?: string; // Optional label like "Summer Sale", "Holiday Special"
}

// Rental history entry for tracking past rental periods
export interface IRentalHistoryEntry {
  startDate: Date;
  endDate: Date;
  monthlyRent: number; // Normalized to monthly equivalent
  tenantName?: string;
  notes?: string;
}

// Visit availability - seller-defined time windows for property viewings
export interface IVisitAvailability {
  enabled: boolean;
  days: number[]; // 0=Sunday, 1=Monday, ..., 6=Saturday
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "18:00"
  slotDurationMinutes: number; // e.g. 30
  notes?: string; // e.g. "Ring bell at gate"
}

export interface IProperty extends Document {
  sellerId: mongoose.Types.ObjectId;
  createdByName: string; // Name of the user who created this listing
  createdByEmail: string; // Email of the user who created this listing
  createdAsRole: 'private_seller' | 'agent' | 'external'; // Which role context was used to create this listing
  createdByAgencyName?: string; // If created as agent, store agency name
  createdByAgencyId?: mongoose.Types.ObjectId; // If created as agent, direct reference to Agency document
  createdByLicenseNumber?: string; // If created as agent, store license number
  propertyId?: string; // Custom property ID assigned by the agency/agent for internal tracking
  listingType: 'sale' | 'rent'; // Whether this property is for sale or rent
  title?: string; // Optional title/headline for the property listing
  status: 'active' | 'pending' | 'sold' | 'rented' | 'draft';
  // Luxury-villa listings are curated: they stay hidden from the public
  // Luxury Villas tab until an admin approves them. Only applicable when
  // propertyType === 'luxury-villa'.
  villaApprovalStatus?: 'pending' | 'approved' | 'rejected';
  villaApprovalReviewedBy?: string;
  villaApprovalReviewedAt?: Date;
  villaApprovalReason?: string;
  soldAt?: Date;
  /** Set when the retention job cleared this listing's media from storage. */
  mediaPurgedAt?: Date;
  price: number;
  isNegotiable?: boolean; // When true, price is "By Negotiation" (price field can be 0)
  // Price discount fields
  originalPrice?: number; // Original price before discount
  priceReducedAt?: Date; // When price was reduced
  priceIntervals?: IPriceInterval[]; // Time-based pricing intervals
  address: string;
  city: string;
  country: string;
  // Present only on the types described by them — a plot of land carries no
  // bedroom count at all, not a zero. See `describedByType` below.
  beds?: number;
  baths?: number;
  livingRooms?: number;
  kitchens?: number;
  diningRooms?: number;
  toilets?: number;
  storageRooms?: number;
  offices?: number;
  openPlanArea?: number;
  landArea?: number;
  buildingArea?: number;
  grossArea?: number;
  netArea?: number;
  parkingType?: ParkingType;
  hallways?: number;
  balconies?: number;
  balconyArea?: number;
  terraces?: number;
  terraceArea?: number;
  basementRooms?: number;
  basementArea?: number;
  parkingArea?: number;
  /** Each balcony, terrace, basement room and parking spot, optionally named. */
  spaceItems?: SpaceItem[];
  sqft: number;
  /** On an under-construction listing this mirrors `expectedCompletionYear`. */
  yearBuilt: number;
  constructionStatus?: ConstructionStatus;
  expectedCompletionYear?: number | null;
  parking: number;
  description: string;
  specialFeatures: string[];
  materials: string[];
  tourUrl?: string;
  virtualTour360Url?: string; // URL for 360 virtual tour (e.g., Matterport, Kuula, etc.)
  hasVirtualTour360: boolean; // Flag indicating if 360 virtual tour is available
  videoUrl?: string; // URL for embedded video (YouTube, TikTok, Instagram, Vimeo, etc.)
  // Generated video fields (auto-generated property showcase video)
  generatedVideoUrl?: string; // URL for the auto-generated property video
  generatedVideoPublicId?: string; // storage key for the generated video
  generatedVideoFormat?: 'vertical' | 'horizontal' | 'square'; // Video format
  generatedVideoDuration?: number; // Duration in seconds
  hasGeneratedVideo: boolean; // Flag indicating if generated video is available
  imageUrl: string;
  imagePublicId?: string; // storage key for main image
  images: IPropertyImage[];
  lat: number;
  lng: number;
  propertyType: PropertyType;
  floorNumber?: number;
  totalFloors?: number;
  floorplanUrl?: string;
  /** Every floor's plan, in order. floorplanUrl mirrors the first. */
  floorplans?: IFloorplanLevel[];
  /** The home's own 360° tour, one uploaded panorama per room (may stand beside virtualTour360Url). */
  tourRooms?: TourRoom[];
  floorplanPublicId?: string; // storage key for floorplan
  lastRenewed: Date;
  views: number;
  saves: number;
  inquiries: number;
  // Promotion fields
  isPromoted: boolean;
  promotionTier?: 'standard' | 'featured' | 'highlight' | 'premium';
  promotionStartDate?: Date;
  promotionEndDate?: Date;
  hasUrgentBadge?: boolean;
  // Amenities fields
  amenities: string[];
  hasBalcony?: boolean;
  hasGarden?: boolean;
  hasElevator?: boolean;
  hasSecurity?: boolean;
  hasAirConditioning?: boolean;
  hasPool?: boolean;
  petsAllowed?: boolean;
  // Distance fields (in km)
  distanceToCenter?: number;
  distanceToSea?: number;
  distanceToSchool?: number;
  distanceToHospital?: number;
  // Advanced property features
  furnishing?: 'furnished' | 'semi-furnished' | 'unfurnished';
  heatingType?: 'central' | 'electric' | 'gas' | 'oil' | 'heat-pump' | 'solar' | 'wood' | 'none';
  condition?: 'new' | 'excellent' | 'good' | 'fair' | 'needs-renovation';
  viewType?: 'sea' | 'mountain' | 'city' | 'park' | 'garden' | 'street';
  energyRating?: 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  // Building orientation (compass direction the property faces)
  orientation?: 'north' | 'south' | 'east' | 'west' | 'northEast' | 'northWest' | 'southEast' | 'southWest';
  // Rental-specific fields (only applicable when listingType === 'rent')
  rentPeriod?: 'monthly' | 'weekly' | 'daily'; // How rent is charged
  securityDeposit?: number; // Security deposit amount
  minimumLeaseDuration?: number; // Minimum lease in months
  maximumLeaseDuration?: number; // Maximum lease in months
  availableFrom?: Date; // When the property is available for move-in
  utilitiesIncluded?: boolean; // Whether utilities (water, electricity, etc.) are included in rent
  internetIncluded?: boolean; // Whether internet is included
  tenantRequirements?: string[]; // e.g. ['no_smoking', 'no_pets', 'references_required', 'employed']
  maxOccupants?: number; // Maximum number of occupants allowed
  rentedAt?: Date; // When the property was rented
  rentedUntil?: Date; // When the rental period ends
  currentTenantName?: string; // Name of current tenant (private, owner-only)
  currentRentalNotes?: string; // Private notes about the current rental
  rentalHistory?: IRentalHistoryEntry[]; // Past rental periods for income tracking
  // Daily rental fields (short-stay / luxury villa)
  checkInTime?: string;
  checkOutTime?: string;
  cleaningFee?: number;
  cancellationPolicy?: 'flexible' | 'moderate' | 'strict' | 'non-refundable';
  breakfastIncluded?: boolean;
  towelsIncluded?: boolean;
  parkingIncluded?: boolean;
  // Visit/viewing availability
  visitAvailability?: IVisitAvailability;
  /** Optional: the home is sold at an auction held elsewhere (bank, notary, auction house). */
  auction?: IPropertyAuction;
  /** Denormalized: start of the soonest upcoming open house (kept by listingEventDates). */
  nextOpenHouseAt?: Date;
  /** Denormalized: the soonest upcoming open house or auction start. */
  nextEventAt?: Date;
  // External-source ingestion fields (set when listing was imported from a third-party site)
  source?: string;
  sourceListingId?: string;
  sourceUrl?: string;
  sourceFetchedAt?: Date;
  sourceMetadata?: Record<string, unknown>;
  // Developments / Residences linkage (all optional). A listing with none of
  // these is a normal standalone listing — the feature never forces a listing
  // into a development. When set, they point at the canonical records in the
  // development_* collections; `unitId` is the physical unit this listing
  // markets (several listings may share one unit).
  developmentId?: mongoose.Types.ObjectId;
  buildingId?: mongoose.Types.ObjectId;
  entranceId?: mongoose.Types.ObjectId;
  floorId?: mongoose.Types.ObjectId;
  unitId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Require a room count only on the types that are described by one.
 *
 * `beds`, `baths` and `livingRooms` are type attributes: the table in
 * `config/typeAttributes` says which types carry them, and the pre-validate
 * hook below *removes* the ones a type does not carry. An unconditional
 * `required: true` turned that removal into a rejection — every land, parking
 * and commercial listing came back 400 "Validation failed", naming three
 * fields the form had correctly declined to send. Asking the same table that
 * strips the field whether it should have been there keeps the two from
 * disagreeing.
 *
 * Under an update validator (`context: 'query'`) `this` is the query, whose
 * `get` reads the update rather than the stored document. An update that does
 * not set the type cannot say what the listing is, so nothing is required
 * there and the document-level hook remains the one that decides.
 */
const describedByType = (attribute: TypeAttribute) =>
  function (this: unknown): boolean {
    const holder = this as { get?: (path: string) => unknown } | null;
    const propertyType = typeof holder?.get === 'function' ? holder.get('propertyType') : undefined;
    if (propertyType === undefined || propertyType === null) return false;

    return attributesForType(propertyType).includes(attribute);
  };

const PropertySchema: Schema = new Schema(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    createdByName: {
      type: String,
      required: true,
      index: true,
    },
    createdByEmail: {
      type: String,
      required: true,
      index: true,
    },
    createdAsRole: {
      type: String,
      enum: ['private_seller', 'agent', 'external'],
      required: true,
      default: 'private_seller',
      index: true, // Index for filtering by role
    },
    createdByAgencyName: {
      type: String,
      required: false,
      index: true, // Index for agency listings
    },
    createdByAgencyId: {
      type: Schema.Types.ObjectId,
      ref: 'Agency',
      required: false,
      index: true, // Index for querying all properties of an agency
    },
    createdByLicenseNumber: {
      type: String,
      required: false,
    },
    propertyId: {
      type: String,
      required: false,
      trim: true,
      maxlength: 50,
      index: true,
    },
    listingType: {
      type: String,
      enum: ['sale', 'rent'],
      default: 'sale',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: false,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'sold', 'rented', 'draft'],
      default: 'active',
      index: true,
    },
    // Admin curation for luxury villas — see interface for details
    villaApprovalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      index: true,
    },
    villaApprovalReviewedBy: { type: String },
    villaApprovalReviewedAt: { type: Date },
    villaApprovalReason: { type: String, maxlength: 1000 },
    soldAt: {
      type: Date,
      index: true,
    },
    mediaPurgedAt: { type: Date },
    price: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    isNegotiable: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Price discount fields
    originalPrice: {
      type: Number,
      min: 0,
    },
    priceReducedAt: {
      type: Date,
      index: true,
    },
    priceIntervals: [
      {
        price: { type: Number, required: true, min: 0 },
        startDate: { type: Date, required: true },
        endDate: { type: Date },
        label: { type: String },
      },
    ],
    address: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
    },
    country: {
      type: String,
      required: true,
      index: true,
    },
    beds: {
      type: Number,
      required: describedByType('beds'),
      min: 0,
    },
    baths: {
      type: Number,
      required: describedByType('baths'),
      min: 0,
    },
    livingRooms: {
      type: Number,
      required: describedByType('livingRooms'),
      min: 0,
    },
    kitchens: {
      type: Number,
      min: 0,
      default: 0,
    },
    diningRooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    toilets: {
      type: Number,
      min: 0,
      default: 0,
    },
    storageRooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    offices: {
      type: Number,
      min: 0,
      default: 0,
    },
    /** Commercial: how much of the floor area is open plan rather than cellular. */
    openPlanArea: {
      type: Number,
      min: 0,
    },
    /**
     * Villa / luxury villa: the plot, and how much of it is built over.
     * No `default` on any of these four — an area the seller did not give is
     * absent, not 0 m², which would print a measurement nobody entered.
     */
    landArea: {
      type: Number,
      min: 0,
    },
    buildingArea: {
      type: Number,
      min: 0,
    },
    /** Apartment: gross includes the share of walls and common parts, net does not. */
    grossArea: {
      type: Number,
      min: 0,
    },
    netArea: {
      type: Number,
      min: 0,
    },
    /** Parking: how the space is arranged. Absent on every other type. */
    parkingType: {
      type: String,
      enum: PARKING_TYPES,
    },
    /**
     * Spaces that come with a home or premises, each a count and a combined
     * area in m². No defaults: one the seller did not give is absent, not a
     * zero, and the type-attributes hook below removes them from the types
     * that do not have them. The areas never feed `sqft` — a basement is not
     * the size of the flat (see SPACE_AREA_ATTRIBUTES).
     */
    hallways: { type: Number, min: 0 },
    balconies: { type: Number, min: 0 },
    balconyArea: { type: Number, min: 0 },
    terraces: { type: Number, min: 0 },
    terraceArea: { type: Number, min: 0 },
    basementRooms: { type: Number, min: 0 },
    basementArea: { type: Number, min: 0 },
    parkingArea: { type: Number, min: 0 },
    /**
     * The same spaces one by one, with the seller's own names ("Rooftop")
     * and sizes. The counts and areas above are derived from these when a
     * client sends them (see listingAttributes/spaceItems).
     */
    spaceItems: {
      type: [
        new Schema(
          {
            kind: { type: String, enum: SPACE_ITEM_KINDS, required: true },
            name: { type: String, trim: true, maxlength: MAX_SPACE_NAME_LENGTH },
            area: { type: Number, min: 0, max: MAX_SPACE_ITEM_AREA },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
    sqft: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    yearBuilt: {
      type: Number,
      required: true,
    },
    // Construction state. Legacy documents have neither field; they read as
    // 'ready', which is what they are. The pair is kept consistent by the
    // pre-validate hook below rather than by two independent field validators,
    // because either field alone is always valid — it is the combination that
    // can be wrong.
    constructionStatus: {
      type: String,
      enum: CONSTRUCTION_STATUSES,
      default: 'ready',
      index: true,
    },
    expectedCompletionYear: {
      type: Number,
    },
    parking: {
      type: Number,
      default: 0,
    },
    description: {
      type: String,
      required: true,
    },
    specialFeatures: {
      type: [String],
      default: [],
    },
    materials: {
      type: [String],
      default: [],
    },
    tourUrl: {
      type: String,
      validate: webAddressRule,
    },
    virtualTour360Url: {
      type: String,
      validate: webAddressRule,
    },
    hasVirtualTour360: {
      type: Boolean,
      default: false,
      index: true,
    },
    videoUrl: {
      type: String,
      validate: webAddressRule,
    },
    // Generated video fields
    generatedVideoUrl: {
      type: String,
    },
    generatedVideoPublicId: {
      type: String,
    },
    generatedVideoFormat: {
      type: String,
      enum: ['vertical', 'horizontal', 'square'],
    },
    generatedVideoDuration: {
      type: Number,
      min: 0,
    },
    hasGeneratedVideo: {
      type: Boolean,
      default: false,
      index: true,
    },
    imageUrl: {
      type: String,
      required: true,
    },
    imagePublicId: {
      type: String,
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String }, // Optional for backwards compatibility
        tag: {
          type: String,
          enum: PROPERTY_IMAGE_TAGS,
          default: 'other',
        },
        floorplanSpot: { type: FloorplanSpotSchema, default: undefined },
      },
    ],
    lat: {
      type: Number,
      required: true,
    },
    lng: {
      type: Number,
      required: true,
    },
    propertyType: {
      type: String,
      enum: [...PROPERTY_TYPES],
      required: true,
    },
    floorNumber: {
      type: Number,
    },
    totalFloors: {
      type: Number,
    },
    floorplanUrl: {
      type: String,
    },
    floorplans: {
      type: [FloorplanLevelSchema],
      default: undefined,
      validate: {
        validator: (v: IFloorplanLevel[] | undefined) => !v || v.length <= MAX_FLOORPLANS,
        message: `A listing can have at most ${MAX_FLOORPLANS} floor plans`,
      },
    },
    floorplanPublicId: {
      type: String,
    },
    tourRooms: {
      type: [TourRoomSchema],
      default: undefined,
      validate: {
        validator: (v: TourRoom[] | undefined) => !v || v.length <= MAX_TOUR_ROOMS,
        message: `A tour holds at most ${MAX_TOUR_ROOMS} rooms`,
      },
    },
    lastRenewed: {
      type: Date,
      default: Date.now,
      index: true,
    },
    views: {
      type: Number,
      default: 0,
    },
    saves: {
      type: Number,
      default: 0,
    },
    inquiries: {
      type: Number,
      default: 0,
    },
    // Promotion fields
    isPromoted: {
      type: Boolean,
      default: false,
      index: true,
    },
    promotionTier: {
      type: String,
      enum: ['standard', 'featured', 'highlight', 'premium'],
      index: true,
    },
    promotionStartDate: {
      type: Date,
    },
    promotionEndDate: {
      type: Date,
    },
    hasUrgentBadge: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Amenities fields
    amenities: {
      type: [String],
      default: [],
      index: true,
    },
    hasBalcony: {
      type: Boolean,
    },
    hasGarden: {
      type: Boolean,
    },
    hasElevator: {
      type: Boolean,
    },
    hasSecurity: {
      type: Boolean,
    },
    hasAirConditioning: {
      type: Boolean,
    },
    hasPool: {
      type: Boolean,
    },
    petsAllowed: {
      type: Boolean,
    },
    // Distance fields (in km)
    distanceToCenter: {
      type: Number,
      min: 0,
    },
    distanceToSea: {
      type: Number,
      min: 0,
    },
    distanceToSchool: {
      type: Number,
      min: 0,
    },
    distanceToHospital: {
      type: Number,
      min: 0,
    },
    // Advanced property features
    furnishing: {
      type: String,
      enum: ['furnished', 'semi-furnished', 'unfurnished'],
      index: true,
    },
    heatingType: {
      type: String,
      enum: ['central', 'electric', 'gas', 'oil', 'heat-pump', 'solar', 'wood', 'none'],
      index: true,
    },
    condition: {
      type: String,
      enum: ['new', 'excellent', 'good', 'fair', 'needs-renovation'],
      index: true,
    },
    viewType: {
      type: String,
      enum: ['sea', 'mountain', 'city', 'park', 'garden', 'street'],
      index: true,
    },
    energyRating: {
      type: String,
      enum: ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'],
      index: true,
    },
    // Building orientation (compass direction the property faces)
    orientation: {
      type: String,
      enum: ['north', 'south', 'east', 'west', 'northEast', 'northWest', 'southEast', 'southWest'],
    },
    // Rental-specific fields
    rentPeriod: {
      type: String,
      enum: ['monthly', 'weekly', 'daily'],
      default: 'monthly',
    },
    securityDeposit: {
      type: Number,
      min: 0,
    },
    minimumLeaseDuration: {
      type: Number,
      min: 1,
    },
    maximumLeaseDuration: {
      type: Number,
      min: 1,
    },
    availableFrom: {
      type: Date,
      index: true,
    },
    utilitiesIncluded: {
      type: Boolean,
    },
    internetIncluded: {
      type: Boolean,
    },
    tenantRequirements: {
      type: [String],
      default: [],
    },
    maxOccupants: {
      type: Number,
      min: 1,
    },
    rentedAt: {
      type: Date,
      index: true,
    },
    rentedUntil: {
      type: Date,
    },
    currentTenantName: {
      type: String,
    },
    currentRentalNotes: {
      type: String,
    },
    rentalHistory: [
      {
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        monthlyRent: { type: Number, required: true, min: 0 },
        tenantName: { type: String },
        notes: { type: String },
      },
    ],
    // Daily rental fields (short-stay / luxury villa)
    checkInTime: { type: String, validate: { validator: isOptionalClockTime, message: CLOCK_TIME_MESSAGE } },
    checkOutTime: { type: String, validate: { validator: isOptionalClockTime, message: CLOCK_TIME_MESSAGE } },
    cleaningFee: { type: Number, min: 0 },
    cancellationPolicy: {
      type: String,
      enum: ['flexible', 'moderate', 'strict', 'non-refundable'],
    },
    breakfastIncluded: { type: Boolean },
    towelsIncluded: { type: Boolean },
    parkingIncluded: { type: Boolean },
    // Visit/viewing availability
    visitAvailability: {
      enabled: { type: Boolean, default: false },
      days: {
        type: [Number],
        default: [1, 2, 3, 4, 5], // Mon-Fri
        validate: {
          validator: (days: unknown[]) => days.every((d) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6),
          message: 'Viewing days must be weekdays 0 (Sunday) to 6 (Saturday)',
        },
      },
      startTime: { type: String, default: '09:00', validate: { validator: isOptionalClockTime, message: CLOCK_TIME_MESSAGE } },
      endTime: {
        type: String,
        default: '18:00',
        validate: [
          { validator: isOptionalClockTime, message: CLOCK_TIME_MESSAGE },
          {
            // Checked against the start time saved with it.
            validator(this: { visitAvailability?: { startTime?: string } } | undefined, end: string) {
              const start = clockMinutes(this?.visitAvailability?.startTime);
              const finish = clockMinutes(end);
              return start === null || finish === null || finish > start;
            },
            message: 'The end time must be after the start time',
          },
        ],
      },
      slotDurationMinutes: { type: Number, default: 30, min: MIN_SLOT_MINUTES, max: MAX_SLOT_MINUTES },
      notes: { type: String },
    },
    // Optional auction details — information only, the bidding happens elsewhere
    auction: {
      type: new Schema(
        {
          startsAt: { type: Date, required: true },
          endsAt: { type: Date },
          mode: { type: String, enum: ['online', 'in_person'], required: true },
          startingPrice: { type: Number, min: 1 },
          location: { type: String, trim: true, maxlength: 300 },
          url: { type: String, trim: true, maxlength: 500 },
          depositNote: { type: String, trim: true, maxlength: 500 },
          reminderSentAt: { type: Date },
        },
        { _id: false },
      ),
      default: undefined,
    },
    nextOpenHouseAt: { type: Date },
    nextEventAt: { type: Date },
    // External ingestion fields
    source: {
      type: String,
      index: true,
    },
    sourceListingId: {
      type: String,
    },
    sourceUrl: {
      type: String,
    },
    sourceFetchedAt: {
      type: Date,
    },
    sourceMetadata: {
      type: Schema.Types.Mixed,
    },
    // Developments / Residences linkage (all optional, additive). Absent on
    // every existing listing; setting them links a listing to a development
    // unit without otherwise changing the listing.
    developmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Development',
      index: true,
    },
    buildingId: {
      type: Schema.Types.ObjectId,
      ref: 'DevelopmentBuilding',
    },
    entranceId: {
      type: Schema.Types.ObjectId,
      ref: 'DevelopmentEntrance',
    },
    floorId: {
      type: Schema.Types.ObjectId,
      ref: 'DevelopmentFloor',
    },
    unitId: {
      type: Schema.Types.ObjectId,
      ref: 'DevelopmentUnit',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Keep the construction pair consistent on every write path — create, update,
 * import and admin edit alike — instead of at each call site.
 *
 * The completion year is optional, so the only rejection is a value that is
 * not a year. Everything else is coerced: an unknown status becomes 'ready',
 * a stray completion year on a ready listing is cleared, and an explicit
 * `null` (how the client says "no handover date") is unset.
 */
/**
 * Keep a listing's attributes to the ones its type actually has.
 *
 * The last word on it, so the API, the importer and the admin screens cannot
 * each decide differently. A parking space filed with a bedroom count does
 * not store a zero — it stores no bedroom field at all, which is what makes
 * the type table the single source of truth rather than a display rule the
 * read side has to remember to apply.
 *
 * Changing a listing's type is the case that matters: the attributes of the
 * old type are cleared rather than left behind, so an apartment converted to
 * a garage stops advertising its bathrooms.
 */
// floorplanUrl is what older readers (cards, SEO, the single-plan viewer)
// use, so it always mirrors the first entry of floorplans when those change.
PropertySchema.pre('validate', function (next) {
  const document = this as unknown as mongoose.Document & IProperty;
  if (document.isModified('floorplans') && Array.isArray(document.floorplans)) {
    const first = document.floorplans[0];
    document.floorplanUrl = first?.url;
    document.floorplanPublicId = first?.publicId;
  }
  next();
});

// The "360° tour" search filter and badge read one flag: a link or rooms of its own.
PropertySchema.pre('validate', function (next) {
  const document = this as unknown as mongoose.Document & IProperty;
  if (['tourRooms', 'virtualTour360Url', 'hasVirtualTour360'].some((field) => document.isModified(field)) && (document.tourRooms?.length || document.isModified('tourRooms'))) {
    document.hasVirtualTour360 = !!document.virtualTour360Url || !!document.tourRooms?.length;
  }
  next();
});

PropertySchema.pre('validate', function (next) {
  // Read and written through the document API rather than by index, so
  // Mongoose tracks the change and an unset attribute is actually removed.
  const doc = this as unknown as IProperty;
  const document = this as unknown as mongoose.Document;

  const supplied: Record<string, unknown> = {};
  for (const attribute of TYPE_ATTRIBUTES) supplied[attribute] = document.get(attribute);

  const result = normalizeTypeAttributes(doc.propertyType, supplied);
  if (!result.ok) {
    this.invalidate('propertyType', result.error as string);
    return next();
  }

  for (const attribute of TYPE_ATTRIBUTES) {
    document.set(attribute, attribute in result.fields ? result.fields[attribute] : undefined);
  }

  // A listing with balconies has a balcony: keep the yes/no flag the search
  // filters on in step with the count, so it cannot hide such a listing.
  if (Number(result.fields.balconies) > 0) document.set('hasBalcony', true);

  // Named spaces go with their counts: a type that lost its terraces loses
  // the named terraces too.
  const items = document.get('spaceItems') as SpaceItem[] | undefined;
  if (Array.isArray(items) && items.length > 0) {
    const kept = spaceItemsForType(items, doc.propertyType, new Set(Object.keys(result.fields)));
    if (kept.length !== items.length) document.set('spaceItems', kept);
  }

  next();
});

/**
 * Backfill `sqft` from a listing's own type-specific breakdown.
 *
 * Runs after the type-attributes hook above so it reads the breakdown once it
 * has already been normalised. `sqft` is required by the schema, so a seller
 * who filled an apartment's gross and net area (or a villa's plot and build)
 * and left the separate total-area box empty would otherwise have it stored
 * as a literal 0 — a real measurement on the document, printed everywhere as
 * "0 m²". See `resolveTotalArea` for which field stands in for which type.
 */
PropertySchema.pre('validate', function (next) {
  const doc = this as unknown as IProperty;
  const document = this as unknown as mongoose.Document;

  const areaInputs: { sqft?: unknown } & Partial<Record<TypeAttribute, unknown>> = { sqft: doc.sqft };
  for (const attribute of TYPE_ATTRIBUTES) areaInputs[attribute] = document.get(attribute);

  document.set('sqft', resolveTotalArea(doc.propertyType, areaInputs));

  next();
});

PropertySchema.pre('validate', function (next) {
  const doc = this as unknown as IProperty;

  const result = normalizeConstructionFields({
    constructionStatus: doc.constructionStatus,
    expectedCompletionYear: doc.expectedCompletionYear,
    yearBuilt: doc.yearBuilt,
  });

  if (!result.ok) {
    this.invalidate('expectedCompletionYear', result.error);
    return next();
  }

  doc.constructionStatus = result.fields.constructionStatus;
  doc.expectedCompletionYear = result.fields.expectedCompletionYear;
  if (result.fields.yearBuilt !== undefined) {
    doc.yearBuilt = result.fields.yearBuilt;
  }
  next();
});

/**
 * Keep the development linkage internally consistent. The refs are all
 * optional, so a standalone listing (none set) is untouched. But a deeper ref
 * cannot float free of its root: a building/entrance/floor/unit reference only
 * means something inside a development, so requiring `developmentId` whenever
 * any of them is present stops half-linked listings from being stored.
 */
PropertySchema.pre('validate', function (next) {
  const doc = this as unknown as IProperty;
  const hasDeeperRef =
    !!doc.buildingId || !!doc.entranceId || !!doc.floorId || !!doc.unitId;
  if (hasDeeperRef && !doc.developmentId) {
    this.invalidate(
      'developmentId',
      'developmentId is required when a building, entrance, floor or unit is linked'
    );
  }
  next();
});

// Compound index for location-based queries
PropertySchema.index({ lat: 1, lng: 1 });
// AI room styler: is this external photo one of a listing's photos?
PropertySchema.index({ 'images.url': 1 });
// Developments: all listings in a development, filtered by status
PropertySchema.index({ developmentId: 1, status: 1 });
// Index for price range queries
PropertySchema.index({ price: 1, status: 1 });
// Index for property type and city queries
PropertySchema.index({ propertyType: 1, city: 1, status: 1 });
// Luxury-villa approval queue + public "approved only" villa listing
PropertySchema.index({ propertyType: 1, villaApprovalStatus: 1, status: 1 });
// Index for promoted properties
PropertySchema.index({ isPromoted: 1, status: 1 });
// Index for promoted properties by tier (for sorting)
PropertySchema.index({ promotionTier: 1, isPromoted: 1, promotionEndDate: 1 });
// Index for urgent properties
PropertySchema.index({ hasUrgentBadge: 1, isPromoted: 1 });
// Index for price-reduced properties
PropertySchema.index({ priceReducedAt: 1, status: 1 });
// Index for listing type filtering (sale vs rent)
PropertySchema.index({ listingType: 1, status: 1 });
// Compound index for rental searches
PropertySchema.index({ listingType: 1, propertyType: 1, city: 1, status: 1 });

// Text index for full-text search on title, description, address, and city
// Weights prioritize title and city matches over description
PropertySchema.index(
  { title: 'text', city: 'text', address: 'text', description: 'text' },
  { weights: { title: 10, city: 5, address: 3, description: 1 }, name: 'text_search_index' }
);

// Compound index for cursor-based pagination (createdAt + _id for tie-breaking)
PropertySchema.index({ status: 1, createdAt: -1, _id: -1 });

// Compound indexes for 100k-scale query patterns
// Price range queries filtered by city (common search pattern)
PropertySchema.index({ city: 1, price: 1, status: 1 });
// Price range queries filtered by country
PropertySchema.index({ country: 1, price: 1, status: 1 });
// Listing type + price sort (sale/rent filtered by price)
PropertySchema.index({ listingType: 1, price: 1, status: 1 });
// Seller's own listings sorted by creation date
PropertySchema.index({ sellerId: 1, status: 1, createdAt: -1 });
// Open houses & auctions: optional filters and the "soonest first" sort
PropertySchema.index({ nextOpenHouseAt: 1 }, { sparse: true });
PropertySchema.index({ 'auction.startsAt': 1 }, { sparse: true });
PropertySchema.index({ nextEventAt: 1 }, { sparse: true });
// Search page. Text comparisons in GET /properties ignore case, and MongoDB only
// uses an index for them when the index has that same collation. The collection
// is close to MongoDB's limit of 64 indexes: replace one rather than add one.
PropertySchema.index(
  { listingType: 1, status: -1, lastRenewed: -1, beds: 1, price: 1, propertyType: 1, country: 1 },
  { name: 'search_newest', collation: { locale: 'en', strength: 2 } }
);
PropertySchema.index(
  { listingType: 1, lat: 1, lng: 1, beds: 1, price: 1, propertyType: 1 },
  { name: 'search_area', collation: { locale: 'en', strength: 2 } }
);
// The same, when neither sale nor rent is chosen: everything, one type (the villas page), one city.
PropertySchema.index({ status: -1, lastRenewed: -1 }, { name: 'search_any', collation: { locale: 'en', strength: 2 } });
PropertySchema.index({ propertyType: 1, status: -1, lastRenewed: -1 }, { name: 'search_type', collation: { locale: 'en', strength: 2 } });
PropertySchema.index({ city: 1, status: -1, lastRenewed: -1 }, { name: 'search_city', collation: { locale: 'en', strength: 2 } });

// Idempotent upsert key for externally ingested listings.
// Partial filter ensures the unique constraint only applies to imported docs (those with `source` set).
PropertySchema.index(
  { source: 1, sourceListingId: 1 },
  {
    unique: true,
    partialFilterExpression: { source: { $exists: true, $type: 'string' } },
    name: 'source_listing_unique',
  }
);

// Residence units must not keep references to deleted listings.
registerListingDevelopmentCleanup(PropertySchema);
registerSurroundingsWarmup(PropertySchema);

export default mongoose.model<IProperty>('Property', PropertySchema);
