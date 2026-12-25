/**
 * Developments feature — shared frontend types.
 *
 * The value lists and the residence, building and units-summary shapes are the
 * API contract's (`backend/src/contracts/residence.ts`), re-exported here under
 * their usual names; the rest are the web app's own views of the API.
 */
import {
  DEVELOPMENT_CATEGORIES, DEVELOPMENT_CONSTRUCTION_STATUSES, UNIT_AVAILABILITY_STATES, SPEC_CATEGORIES,
  NEARBY_KINDS, TRAVEL_MODES, BUILDING_KINDS, ENTRANCE_KINDS, UNIT_FEATURES, UNIT_ORIENTATIONS, UNIT_VIEWS,
  UNIT_TYPES, BUILDER_SOCIAL_NETWORKS, SCENE_VIEW_DIRECTIONS, UNIT_CURRENCY,
} from '@/backend/src/contracts/residence';
import type {
  DevelopmentCategory, DevelopmentConstructionStatus, UnitAvailability, SpecCategory, NearbyKind, TravelMode,
  BuildingKind, EntranceKind, UnitFeature, BuilderSocialNetwork, SceneViewDirection, DevelopmentStatus,
  DevelopmentRole, DevelopmentBuilderDTO, DevelopmentBuildingDTO, DevelopmentContactDTO, DevelopmentDTO,
  DevelopmentPhotoDTO, DevelopmentStatsDTO, NearbyPlaceDTO, PaymentPlanDTO, ResidenceMilestoneDTO,
  ResidenceSpecDTO, UnitsSummaryDTO,
} from '@/backend/src/contracts/residence';

export {
  DEVELOPMENT_CATEGORIES, DEVELOPMENT_CONSTRUCTION_STATUSES, UNIT_AVAILABILITY_STATES, SPEC_CATEGORIES,
  NEARBY_KINDS, TRAVEL_MODES, BUILDING_KINDS, ENTRANCE_KINDS, UNIT_FEATURES, UNIT_ORIENTATIONS, UNIT_VIEWS,
  UNIT_TYPES, BUILDER_SOCIAL_NETWORKS, SCENE_VIEW_DIRECTIONS, UNIT_CURRENCY,
};
export type {
  DevelopmentCategory, DevelopmentConstructionStatus, UnitAvailability, SpecCategory, NearbyKind, TravelMode,
  BuildingKind, EntranceKind, UnitFeature, BuilderSocialNetwork, SceneViewDirection, DevelopmentStatus,
  DevelopmentRole,
};

export type DevelopmentContact = DevelopmentContactDTO;

export type DevelopmentStats = DevelopmentStatsDTO;

export type Development = DevelopmentDTO;

export type ResidenceSpec = ResidenceSpecDTO;

export type ResidenceMilestone = ResidenceMilestoneDTO;

export type PaymentPlan = PaymentPlanDTO;

export type NearbyPlace = NearbyPlaceDTO;

export type DevelopmentPhoto = DevelopmentPhotoDTO;

export type DevelopmentBuilding = DevelopmentBuildingDTO;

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

/** Each network's brand name, the same in every language. */
export const BUILDER_SOCIAL_LABELS: Record<BuilderSocialNetwork, string> = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube' };

export type DevelopmentBuilder = DevelopmentBuilderDTO;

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

export type UnitsSummary = UnitsSummaryDTO;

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
  unit?: { id: string; unitNumber: string; buildingName?: string; floorLabel?: string };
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
// Mirrors backend/src/modules/residences/domain/developments.ts and the explorer endpoints. Every
// id is the encoded (16-char) form; the API accepts encoded or raw ids.

export type UnitVisibility = 'public' | 'hidden';
export type PriceVisibility = 'public' | 'on_request';
/** Which input decided a unit's effective availability. */
export type AvailabilitySource = 'unit' | 'listing';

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
