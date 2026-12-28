/**
 * Developments feature — shared frontend types.
 *
 * These mirror the backend contract in `backend/src/config/developments.ts` and
 * the development_* models. Kept as plain, narrow types so components and hooks
 * stay decoupled from transport details.
 */
import type { SceneLight } from '../time-of-day/domain/timeOfDay';
import type { TourRoom } from '../virtual-tour/domain/tourRooms';

export const DEVELOPMENT_CATEGORIES = [
  'apartment_building',
  'residential_towers',
  'resort',
  'villa_complex',
  'gated_community',
  'mixed_use',
  'apartment_hotel',
] as const;
export type DevelopmentCategory = (typeof DEVELOPMENT_CATEGORIES)[number];

export const DEVELOPMENT_CONSTRUCTION_STATUSES = [
  'planned',
  'under_construction',
  'nearing_completion',
  'completed',
] as const;
export type DevelopmentConstructionStatus =
  (typeof DEVELOPMENT_CONSTRUCTION_STATUSES)[number];

export type DevelopmentStatus = 'draft' | 'published' | 'archived';

export const UNIT_AVAILABILITY_STATES = [
  'available',
  'reserved',
  'sold',
  'rented',
  'not_released',
  'unavailable',
] as const;
export type UnitAvailability = (typeof UNIT_AVAILABILITY_STATES)[number];

export type DevelopmentRole =
  | 'owner'
  | 'manager'
  | 'sales_manager'
  | 'sales_agent'
  | 'editor'
  | 'viewer';

export interface DevelopmentContact {
  name?: string;
  email?: string;
  phone?: string;
}

export interface DevelopmentStats {
  buildings: number;
  units: number;
  available: number;
}

export interface Development {
  id: string;
  ownerId: string;
  ownerType: 'user' | 'agency';
  agencyId?: string;
  name: string;
  slug: string;
  description?: string;
  country: string;
  city: string;
  municipality?: string;
  address?: string;
  lat?: number;
  lng?: number;
  category: DevelopmentCategory;
  constructionStatus: DevelopmentConstructionStatus;
  expectedCompletionDate?: string;
  /** Year a completed residence was built (only set while `completed`). */
  yearBuilt?: number;
  amenities: string[];
  website?: string;
  contact?: DevelopmentContact;
  /** Present once the owner has named the builder. */
  builder?: DevelopmentBuilder;
  coverImage?: string;
  /** Lists only: the cover, else the first gallery photo, else the first published explorer picture. */
  previewImage?: string;
  /** Lists only: the lowest price a buyer sees on its homes (a linked sale listing's price included), when any is shown. */
  priceFrom?: number;
  /** More photos of the residence, in the owner's order (at most 15). */
  gallery?: DevelopmentPhoto[];
  /** Whether buyers may send an inquiry about a unit that has no linked listing. */
  allowUnitInquiries?: boolean;
  specifications?: ResidenceSpec[];
  milestones?: ResidenceMilestone[];
  paymentPlan?: PaymentPlan;
  nearby?: NearbyPlace[];
  status: DevelopmentStatus;
  publishedAt?: string;
  stats: DevelopmentStats;
  createdAt: string;
  updatedAt: string;
}

/** Residence profile choices — mirror backend config/developments.ts. */
export const SPEC_CATEGORIES = [
  'structure', 'facade', 'windows', 'insulation', 'heating', 'cooling', 'ventilation', 'flooring',
  'kitchen', 'bathrooms', 'doors', 'lifts', 'seismic', 'energy', 'security', 'parking', 'other',
] as const;
export type SpecCategory = (typeof SPEC_CATEGORIES)[number];

export const NEARBY_KINDS = [
  'centre', 'school', 'kindergarten', 'university', 'supermarket', 'shopping', 'pharmacy', 'hospital',
  'park', 'gym', 'restaurant', 'transit', 'beach', 'airport', 'other',
] as const;
export type NearbyKind = (typeof NEARBY_KINDS)[number];

export const TRAVEL_MODES = ['walk', 'drive', 'transit'] as const;
export type TravelMode = (typeof TRAVEL_MODES)[number];

/** One line of the building specification ("Windows: triple-glazed PVC"). */
export interface ResidenceSpec {
  category: SpecCategory;
  text: string;
}

/** A construction milestone; `date` is an ISO date on the first of its month. */
export interface ResidenceMilestone {
  title: string;
  date: string;
  done: boolean;
  note?: string;
  /** One of the residence's own photos. */
  photoUrl?: string;
}

/** Instalments that add up to 100%. */
export interface PaymentPlan {
  steps: { label: string; percent: number }[];
  note?: string;
}

/** A place nearby and how long it takes to get there. */
export interface NearbyPlace {
  kind: NearbyKind;
  name?: string;
  minutes: number;
  mode: TravelMode;
}

/** A residence gallery photo (public: no storage key). */
export interface DevelopmentPhoto {
  url: string;
  width?: number;
  height?: number;
}

/** 'building' has floors; 'zone' (villas of a resort) keeps its homes on one level. Mirrors backend BUILDING_KINDS. */
export const BUILDING_KINDS = ['building', 'zone'] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];

export interface DevelopmentBuilding {
  id: string;
  developmentId: string;
  name: string;
  code?: string;
  slug: string;
  /** Missing on records saved before zones existed: a building. */
  kind?: BuildingKind;
  description?: string;
  totalFloors?: number;
  basementLevels?: number;
  order: number;
  /** Public availability summary (visible units only); `withTour` counts units with a 360° tour. */
  stats?: { units: number; available: number; withTour?: number };
}

/** What kind of door an entrance is (same list as the server). */
export const ENTRANCE_KINDS = ['main', 'side', 'garage', 'service'] as const;
export type EntranceKind = (typeof ENTRANCE_KINDS)[number];

/** A building's entrance: on the dashboard and, with `stats`, for buyers. */
export interface DevelopmentEntrance {
  id: string;
  buildingId: string;
  name: string;
  code?: string;
  kind: EntranceKind;
  /** Step-free access. */
  accessible: boolean;
  note?: string;
  order: number;
  /** Public only: the visible homes it serves, and how many are available. */
  stats?: { units: number; available: number };
}

/** Fields the owner sends when adding or changing an entrance. */
export interface EntrancePayload {
  name?: string;
  code?: string | null;
  kind?: EntranceKind;
  accessible?: boolean;
  note?: string | null;
}

export interface DevelopmentFloor {
  id: string;
  developmentId: string;
  buildingId: string;
  entranceId?: string;
  label: string;
  level: number;
  kind: string;
  order: number;
  /** Public only: the floor has a published picture (the explorer opens it there). */
  hasViews?: boolean;
}

export interface DevelopmentUnit {
  id: string;
  developmentId: string;
  buildingId: string;
  entranceId?: string;
  floorId: string;
  unitNumber: string;
  unitType: string;
  totalArea?: number;
  netArea?: number;
  grossArea?: number;
  beds?: number;
  baths?: number;
  livingRooms?: number;
  /** Storeys of the home itself (a two-storey villa is 2), 1–10; unset for a flat. */
  storeys?: number;
  /** Outdoor area that is not a terrace, m². `netArea` is the internal area. */
  externalArea?: number;
  terraceArea?: number;
  balconies?: number;
  terraces?: number;
  orientation?: string;
  viewType?: string;
  features?: string[];
  description?: string;
  /**
   * Link to a 360° virtual tour. In the dashboard: the unit's own link. In public
   * responses: the tour buyers see (its own, else its linked listing's; see `tourSource`).
   */
  virtualTourUrl?: string;
  /** The home's own 360° tour, one panorama per room (shown instead of the link). */
  tourRooms?: TourRoom[];
  price?: number;
  currency?: string;
  pricePerSqm?: number;
  availability: UnitAvailability;
  /** Dashboard only; public responses never include hidden units. */
  visibility?: UnitVisibility;
  /** Dashboard only; publicly surfaced as `priceOnRequest`. */
  priceVisibility?: PriceVisibility;
  floorplan?: UnitImage;
  gallery?: UnitImage[];
  listingIds: string[];
  /** Parking spots / storage rooms (units of their own) this unit is sold with. */
  linkedUnitIds?: string[];
  primaryListingId?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Apartment feature flags buyers filter on — mirrors backend UNIT_FEATURES. */
export const UNIT_FEATURES = [
  'big_terrace',
  'duplex',
  'penthouse',
  'studio',
  'garden',
  'corner',
  'furnished',
  'parking',
  'storage',
  'sea_view',
  'two_sided',
  'smart_home',
] as const;
export type UnitFeature = (typeof UNIT_FEATURES)[number];

/** Fixed unit choices — mirror backend config/developments.ts (shared with listings). */
export const UNIT_ORIENTATIONS = ['north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest'] as const;
export const UNIT_VIEWS = ['sea', 'mountain', 'city', 'park', 'garden', 'street', 'courtyard', 'panoramic', 'lake', 'river'] as const;
export const UNIT_TYPES = ['apartment', 'studio', 'duplex', 'penthouse', 'townhouse', 'villa', 'office', 'retail', 'commercial', 'parking', 'storage'] as const;
/** Every residence price is in euros. */
export const UNIT_CURRENCY = 'EUR';

/** Unit fields read from one of the owner's listings ("Fill from a listing"). */
export interface UnitPrefill {
  listing: { id: string; title: string; imageUrl?: string; listingType: 'sale' | 'rent' };
  fields: Partial<{
    unitType: string;
    beds: number;
    baths: number;
    livingRooms: number;
    totalArea: number;
    netArea: number;
    balconies: number;
    price: number;
    pricePerSqm: number;
    orientation: string;
    viewType: string;
    description: string;
    features: UnitFeature[];
  }>;
  floorLevel?: number;
  skipped: ('rentPrice' | 'negotiablePrice')[];
}

// --- Request/response payloads -------------------------------------------

export interface CreateDevelopmentPayload {
  name: string;
  description?: string;
  country: string;
  city: string;
  municipality?: string;
  address?: string;
  lat?: number;
  lng?: number;
  category: DevelopmentCategory;
  constructionStatus?: DevelopmentConstructionStatus;
  /** ISO date (yyyy-mm-dd); an empty string clears it. */
  expectedCompletionDate?: string;
  /** Year built, for a completed residence; `null` clears it. */
  yearBuilt?: number | null;
  amenities?: string[];
  website?: string;
  agencyId?: string;
}

export const BUILDER_SOCIAL_NETWORKS = ['facebook', 'instagram', 'linkedin', 'youtube'] as const;
export type BuilderSocialNetwork = (typeof BUILDER_SOCIAL_NETWORKS)[number];
/** Each network's brand name, the same in every language. */
export const BUILDER_SOCIAL_LABELS: Record<BuilderSocialNetwork, string> = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube' };

/** The company building the residence, shown to buyers on the residence page. */
export interface DevelopmentBuilder {
  name: string;
  tagline?: string;
  about?: string;
  foundedYear?: number;
  completedProjects?: number;
  licenseNumber?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  socials?: Partial<Record<BuilderSocialNetwork, string>>;
  logo?: { url: string };
  banner?: { url: string };
  /**
   * Public only: 'business' when the builder is linked to its Business Directory company (its details shown),
   * 'agency' when no builder was named and the publishing agency stands in (from its agency page).
   */
  source?: 'agency' | 'business';
  /** With `source: 'agency'`: the agency's own page. */
  agencySlug?: string;
  /** With `source: 'business'`: the company's Business Directory page. */
  businessSlug?: string;
  /** Dashboard only: the linked Business Directory listing (encoded id). */
  businessListingId?: string;
}

/** The company behind a residence, on its own page: its profile and its other residences on the platform. */
export interface PublicDeveloper {
  builder: DevelopmentBuilder;
  /** This residence first, then the other published residences of the same account naming the same builder (newest first, at most 12 others). */
  residences: Development[];
}

/** What the builder form sends: its text fields (logo and banner upload separately). */
export type BuilderPayload = Omit<DevelopmentBuilder, 'logo' | 'banner'>;

export type UpdateDevelopmentPayload = Partial<Omit<CreateDevelopmentPayload, 'lat' | 'lng'>> & {
  /** `null` clears the coordinates. */
  lat?: number | null;
  lng?: number | null;
  /** `null` removes the sales contact. */
  contact?: DevelopmentContact | null;
  /** `null` removes the builder's text (the logo and banner are removed separately). */
  builder?: BuilderPayload | null;
  allowUnitInquiries?: boolean;
  /** An empty list (or a plan without steps) clears the field. */
  specifications?: ResidenceSpec[];
  /** `date` as "YYYY-MM". */
  milestones?: Array<Omit<ResidenceMilestone, 'date'> & { date: string }>;
  paymentPlan?: PaymentPlan;
  nearby?: NearbyPlace[];
};

export interface CreateBuildingPayload {
  name: string;
  code?: string;
  kind?: BuildingKind;
  description?: string;
  totalFloors?: number;
  basementLevels?: number;
  order?: number;
}

export interface CreateFloorPayload {
  buildingId: string;
  label: string;
  level: number;
  kind?: string;
  entranceId?: string;
  order?: number;
}

export interface CreateUnitPayload {
  buildingId: string;
  /** Left out for a zone: the server keeps its homes on the zone's one level. */
  floorId?: string;
  entranceId?: string;
  unitNumber: string;
  unitType: string;
  totalArea?: number;
  netArea?: number;
  grossArea?: number;
  beds?: number;
  baths?: number;
  livingRooms?: number;
  storeys?: number;
  balconies?: number;
  orientation?: string;
  viewType?: string;
  description?: string;
  features?: string[];
  price?: number;
  pricePerSqm?: number;
  currency?: string;
  availability?: UnitAvailability;
}

export type ConflictCode =
  | 'listing_already_attached_elsewhere'
  | 'listing_not_controlled_by_caller'
  | 'unit_in_other_development'
  | 'listing_archived_or_sold'
  | 'already_attached_to_this_unit';

export interface AttachmentConflict {
  code: ConflictCode;
  message: string;
  blocking: boolean;
}

export interface AttachResult {
  unit: DevelopmentUnit;
  listingId: string;
  conflicts: AttachmentConflict[];
}

export interface PreviewResult {
  conflicts: AttachmentConflict[];
  canAttach: boolean;
}

export interface BulkAttachResult {
  attached: string[];
  /** `reason` is English for logs; `code` is translated (developments:apiErrors). */
  failed: { listingId: string; unitId: string; reason: string; code?: string }[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
}

/** A unit as exposed to the public, enriched with its building/floor labels. */
export interface PublicUnit extends DevelopmentUnit {
  buildingName?: string | null;
  /** Its entrance's name, when the building has entrances. */
  entranceName?: string | null;
  floorLabel?: string | null;
  floorLevel?: number | null;
  /** `availability` here is EFFECTIVE (unit ∧ linked listings); this says which decided it. */
  availabilitySource?: AvailabilitySource;
  /** Price withheld publicly; `price`/`pricePerSqm` are absent. */
  priceOnRequest?: boolean;
  /** With `priceOnRequest`: its linked listing is "by negotiation", so the unit says so too. */
  priceNegotiable?: boolean;
  /** Whether a published listing is attached (`primaryListingId` is then set). */
  hasListing?: boolean;
  /** How many rooms its own 360° tour has; the rooms themselves come with the apartment, not in lists. */
  tourRoomCount?: number;
  /** Where `virtualTourUrl` comes from: the unit itself or its linked listing. */
  tourSource?: 'unit' | 'listing';
  /** For a parking spot / storage room: the units it is sold with. */
  soldWithUnitIds?: string[];
  /** `listing`: beds, baths, area and (for a sale) price come from its linked listing, which is authoritative. */
  factsSource?: 'listing';
  /** The card's photo: its own first photo, else its linked listing's cover. */
  coverUrl?: string;
  /** Whose plan `floorplan` is: the unit's own, or its linked listing's (when it has none). */
  floorplanSource?: 'unit' | 'listing';
  /** Detail only, with a listing's plan: every floor of it (Floor 1, Floor 2…), in order. */
  floorplans?: { url: string; label?: string }[];
}

/** A unit sold together with the one shown: what it comes with, or what it is sold with. */
export interface UnitCompanion {
  relation: 'comes_with' | 'sold_with';
  unit: PublicUnit;
}

export interface UnitsSummary {
  total: number;
  available: number;
  priceMin: number | null;
  priceMax: number | null;
  currency: string;
}

/** A marketing listing attached to a unit, as shown on the unit detail page. */
export interface LinkedListing {
  id: string;
  title?: string;
  imageUrl?: string;
  /** `tag` is the listing's room tag for the photo (living_room, kitchen, …), when it has one. */
  images?: { url: string; tag?: string; floorplanSpot?: UnitPhotoSpot }[];
  price?: number;
  listingType?: 'sale' | 'rent';
  beds?: number;
  baths?: number;
  sqft?: number;
  createdByName?: string;
  createdByAgencyName?: string;
  status?: 'active' | 'pending' | 'sold' | 'rented';
  isNegotiable?: boolean;
}

export interface PublicUnitDetail {
  unit: PublicUnit;
  development: {
    name: string;
    slug: string;
    city: string;
    country: string;
    allowUnitInquiries?: boolean;
  };
  listings: LinkedListing[];
  companions?: UnitCompanion[];
}

// --- Interactive scenes (visual map / floor-plan editor) ------------------

export type HotspotShape = 'polygon' | 'rect';
export type HotspotLinkType = 'building' | 'entrance' | 'floor' | 'unit' | 'listing';
export type SceneTargetType = 'development' | 'building' | 'floor';

export interface Hotspot {
  id: string;
  shape: HotspotShape;
  /** Vertices (polygon) or the two opposite corners (rect), each [x,y] in 0–1. */
  points: number[][];
  label?: string;
  linkType: HotspotLinkType;
  linkId: string;
  z: number;
  /** Public views only: facts about the linked listing (linkType 'listing'). */
  listing?: HotspotListingSummary;
}

/** What the public explorer knows about a listing a region links to. */
export interface HotspotListingSummary {
  title?: string;
  price?: number;
  listingType?: 'sale' | 'rent';
  rentPeriod?: string;
  /** m² */
  area?: number;
  beds?: number;
  baths?: number;
  floorNumber?: number;
  totalFloors?: number;
  propertyType?: string;
  status?: string;
  imageUrl?: string;
  /** The listing has a 360° virtual tour. */
  hasTour?: boolean;
}

export interface SceneVersion {
  hotspots: Hotspot[];
  version: number;
  publishedAt?: string;
}

export interface Scene {
  id: string;
  developmentId: string;
  targetType: SceneTargetType;
  targetId: string;
  /** One camera perspective of the target; unique per target ('main' for legacy). */
  viewKey: string;
  viewName?: string;
  viewDirection: SceneViewDirection;
  sortOrder: number;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  /** The time of day the view's own picture shows ('day' when unset). */
  light?: SceneLight;
  /** The same shot at other times of day. */
  lightImages?: Array<{ light: SceneLight; url: string; width: number; height: number }>;
  draft: SceneVersion;
  published?: SceneVersion;
  version: number;
}

export interface PublishedScene {
  targetType: SceneTargetType;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  hotspots: Hotspot[];
}

// --- Follow & alerts ------------------------------------------------------

export interface FollowPreferences {
  newUnits: boolean;
  priceReductions: boolean;
  availabilityChanges: boolean;
  newBuildings: boolean;
}

export interface FollowFilters {
  minBeds?: number;
  maxBeds?: number;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
}

export interface DevelopmentFollow {
  id: string;
  developmentId: string;
  preferences: FollowPreferences;
  filters: FollowFilters;
}

// --- Listing-creation suggestions -----------------------------------------

/** Live unit counts behind the dashboard dropdowns (ids encoded). */
export interface UnitFacets {
  total: number;
  byBuilding: Record<string, number>;
  byFloor: Record<string, number>;
  byAvailability: Record<string, number>;
  byVisibility: Record<string, number>;
}

/** What a spreadsheet import created/changed (or would, for a dry run). */
export interface UnitImportSummary {
  rows: number;
  buildingsCreated: string[];
  /** "Building · Entrance" for each entrance the file adds (absent from older servers). */
  entrancesCreated?: string[];
  /** Set when the file adds more buildings than the residence's plan allows. */
  buildingLimit?: { limit: number; current: number; allowed: number };
  floorsCreated: number;
  unitsCreated: number;
  unitsUpdated: number;
  unchanged: number;
  skippedExisting: number;
  /** Rows that can't be imported; `code` (+ `field`, `params`) is translated, `message` is English for logs. */
  errors: { row: number; message: string; code?: string; field?: string; params?: Record<string, string | number> }[];
  dryRun: boolean;
}

/** "Part of <residence>" on a listing's detail page. */
export interface ListingResidence {
  name: string;
  slug: string;
  city: string;
  unit?: { id: string; unitNumber: string; buildingName?: string; floorLabel?: string; hasTourRooms?: boolean };
}

export interface NearbySuggestion {
  development: Development;
  distanceM: number;
  matchScore: number;
  canAttach: boolean;
  /**
   * Where the listing asked about (`listingId`) is attached in this residence:
   * `{}` = linked to the residence only, with `unitNumber` = on that apartment,
   * `null`/absent = not attached here.
   */
  attachment?: { unitId?: string; unitNumber?: string; buildingName?: string } | null;
}

/** A listing the caller controls, for the scene editor's listing picker. */
export interface ControllableListing {
  id: string;
  title: string;
  imageUrl?: string;
  price?: number;
  listingType?: 'sale' | 'rent';
  city?: string;
}

// --- Interactive residence explorer: contracts ----------------------------
// Mirrors backend/src/config/developments.ts and the explorer endpoints. Every
// id is the encoded (16-char) form; the API accepts encoded or raw ids.

export type UnitVisibility = 'public' | 'hidden';
export type PriceVisibility = 'public' | 'on_request';
/** Which input decided a unit's effective availability. */
export type AvailabilitySource = 'unit' | 'listing';

export const SCENE_VIEW_DIRECTIONS = [
  'front',
  'back',
  'left',
  'right',
  'aerial',
  'courtyard',
  'custom',
] as const;
export type SceneViewDirection = (typeof SCENE_VIEW_DIRECTIONS)[number];
/** Matches backend SCENE_VIEW_KEY_PATTERN. */
export const SCENE_VIEW_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const MAX_HOTSPOTS_PER_SCENE = 2000;

export interface UnitImage {
  url: string;
  width?: number;
  height?: number;
  /** Gallery photos only: where on the unit's floor plan it was taken and which way the camera faced. */
  floorplanSpot?: UnitPhotoSpot;
}

/** A camera on a unit's floor plan: x/y in percent of the plan, angle clockwise from up. */
export interface UnitPhotoSpot {
  x: number;
  y: number;
  angle: number;
  /** A listing's plans only: which floor's plan (0 = the first). */
  floor?: number;
}

/** One photo placed on (or, with null, taken off) the unit's floor plan. */
export interface UnitPhotoSpotChange {
  url: string;
  spot: UnitPhotoSpot | null;
}

/** A unit as the dashboard inventory sees it (GET /dashboard/developments/:id/units). */
export interface DashboardUnit extends DevelopmentUnit {
  effectiveAvailability: UnitAvailability;
  availabilitySource: AvailabilitySource;
  buildingName?: string | null;
  floorLabel?: string | null;
  floorLevel?: number | null;
  /** `hasTour`: the listing has a 360° tour (shown on the unit when it has none of its own). */
  linkedListings: Array<{ id: string; title: string; status: string; hasTour?: boolean }>;
  /** For a parking spot / storage room: the units it comes with. */
  soldWith?: Array<{ id: string; unitNumber: string }>;
}

export type UnitSort =
  | 'unitNumber'
  | '-unitNumber'
  | 'price'
  | '-price'
  | 'floor'
  | '-floor'
  | 'updatedAt'
  | '-updatedAt';

export interface UnitListQuery {
  search?: string;
  buildingId?: string;
  floorId?: string;
  availability?: UnitAvailability;
  visibility?: UnitVisibility;
  /** true → only units with a linked listing; false → only units without one. */
  hasListing?: boolean;
  /** Fetch exactly these units (≤200), e.g. to label regions linked beyond the first page. */
  ids?: string[];
  /** Only these unit types (e.g. the parking spots and storage rooms an apartment can come with). */
  unitType?: string[];
  sort?: UnitSort;
  limit?: number;
  skip?: number;
}

/**
 * PATCH /dashboard/developments/:id/units/:unitId. Field-level authorization:
 * price fields need `price.change`, `availability` needs `availability.change`,
 * everything else `unit.manage`.
 */
export interface UpdateUnitPayload {
  unitNumber?: string;
  unitType?: string;
  buildingId?: string;
  floorId?: string;
  /** One of its building's entrances; null takes it out of any. */
  entranceId?: string | null;
  beds?: number | null;
  baths?: number | null;
  livingRooms?: number | null;
  storeys?: number | null;
  totalArea?: number | null;
  netArea?: number | null;
  grossArea?: number | null;
  externalArea?: number | null;
  terraceArea?: number | null;
  balconies?: number | null;
  terraces?: number | null;
  orientation?: string | null;
  viewType?: string | null;
  features?: string[];
  /** Parking spots / storage rooms it comes with; null clears them. */
  linkedUnitIds?: string[] | null;
  /** With a change of availability: which of them take the same new status (the seller's choice). */
  alsoLinkedUnitIds?: string[];
  description?: string | null;
  virtualTourUrl?: string | null;
  visibility?: UnitVisibility;
  priceVisibility?: PriceVisibility;
  price?: number | null;
  currency?: string | null;
  pricePerSqm?: number | null;
  availability?: UnitAvailability;
}

export interface BulkUnitUpdatePayload {
  unitIds: string[];
  availability?: UnitAvailability;
  visibility?: UnitVisibility;
  /** Also give the selected units' parking spots / storage rooms the new availability. */
  includeLinked?: boolean;
}

export interface UpdateBuildingPayload {
  name?: string;
  code?: string;
  kind?: BuildingKind;
  description?: string;
  totalFloors?: number;
  basementLevels?: number;
  order?: number;
}

export interface UpdateFloorPayload {
  label?: string;
  level?: number;
  kind?: string;
  order?: number;
}

/** POST /dashboard/developments/:id/scenes (multipart). */
export interface UpsertSceneImageInput {
  targetType: SceneTargetType;
  targetId?: string;
  file: File;
  viewKey?: string;
  viewName?: string;
  viewDirection?: SceneViewDirection;
  sortOrder?: number;
  /** Drop existing regions (used when a replacement image changes aspect ratio). */
  clearHotspots?: boolean;
}

export interface UpsertSceneImageResult {
  scene: Scene;
  /** The replacement image's aspect ratio differs from the old one; regions may be misaligned. */
  aspectChanged: boolean;
}

export interface SceneViewMetaPayload {
  viewName?: string;
  viewDirection?: SceneViewDirection;
  sortOrder?: number;
}

/** One rejected hotspot in a 400 from PATCH .../scenes/:sceneId/draft. */
export interface HotspotIssue {
  index: number;
  hotspotId?: string;
  code:
    | 'non_finite'
    | 'out_of_bounds'
    | 'invalid_rect'
    | 'too_few_points'
    | 'too_many_points'
    | 'duplicate_points'
    | 'zero_area'
    | 'self_intersecting'
    | 'invalid_link_type'
    | 'missing_link'
    | 'link_not_found'
    | 'invalid_shape'
    | 'too_many_hotspots'
    | 'invalid_id'
    | 'invalid_label';
  /** Which part of the hotspot failed (e.g. 'points', 'linkId', 'label'). */
  field?: string;
  message: string;
}

/** A published view as the public explorer receives it (GET /developments/:slug/views). */
export interface PublicSceneView {
  viewKey: string;
  viewName?: string;
  viewDirection: SceneViewDirection;
  sortOrder: number;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  /** Only when the view has pictures of other times of day: what its own shows, and the others in day order. */
  light?: SceneLight;
  lights?: Array<{ light: SceneLight; imageUrl: string }>;
  /** Already filtered server-side to links a visitor may see. */
  hotspots: Hotspot[];
}

/** POST /developments/:slug/units/:unitId/inquiries — for units with no listing. */
export interface UnitInquiryPayload {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

/** An inquiry about the whole residence; `bedrooms` is the type asked about (0 = studio). */
export interface ResidenceInquiryPayload extends UnitInquiryPayload {
  bedrooms?: number;
}

/** One row of a development's audit trail (GET /dashboard/developments/:id/audit). */
export interface AuditEntry {
  id: string;
  /** e.g. 'unit.update', 'price.change' — see backend DevelopmentAuditAction. */
  action: string;
  actorId: string | null;
  actorName: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLogQuery {
  /** ≤ 100 (server default 25). */
  limit?: number;
  skip?: number;
  /** An exact action ('unit.update') or a family prefix without a dot ('unit'). */
  action?: string;
}

export interface AuditLogPage {
  entries: AuditEntry[];
  total: number;
}
export * from './billing';
