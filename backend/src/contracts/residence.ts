/**
 * Residences (developments) as the API sends and stores them: the controlled
 * vocabularies the schemas enforce and the dashboard and explorer offer, and the
 * public residence, building and units summary. The backend's rules over these
 * (guards, the permission matrix) stay in `modules/residences/domain`.
 * See README.md.
 */

/** What kind of development a project is. */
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

/**
 * Construction state of a development or building. Intentionally compatible
 * with the listing-level `constructionStatus` vocabulary so the two can be
 * reasoned about together, with the extra states a whole project needs.
 */
export const DEVELOPMENT_CONSTRUCTION_STATUSES = [
  'planned',
  'under_construction',
  'nearing_completion',
  'completed',
] as const;
export type DevelopmentConstructionStatus =
  (typeof DEVELOPMENT_CONSTRUCTION_STATUSES)[number];

/** Lifecycle of a development, building, floor, unit or scene record. */
export const DEVELOPMENT_STATUSES = ['draft', 'published', 'archived'] as const;
export type DevelopmentStatus = (typeof DEVELOPMENT_STATUSES)[number];

/**
 * Availability of a physical unit. This is the canonical set the public
 * explorer renders; linked marketing listings never widen it. Colour alone is
 * never used to convey these — the UI always pairs colour with text.
 */
export const UNIT_AVAILABILITY_STATES = [
  'available',
  'reserved',
  'sold',
  'rented',
  'not_released',
  'unavailable',
] as const;
export type UnitAvailability = (typeof UNIT_AVAILABILITY_STATES)[number];

/**
 * Whether a unit exists for buyers at all. `hidden` is the spec's
 * "hidden/draft": the unit is invisible on every public endpoint — not listed,
 * not counted, and any explorer hotspot pointing at it is stripped.
 */
export const UNIT_VISIBILITIES = ['public', 'hidden'] as const;
export type UnitVisibility = (typeof UNIT_VISIBILITIES)[number];

/**
 * Whether a unit's price may be shown publicly. `on_request` keeps the unit
 * visible but strips price and price-per-m² from every public response.
 */
export const PRICE_VISIBILITIES = ['public', 'on_request'] as const;
export type PriceVisibility = (typeof PRICE_VISIBILITIES)[number];

/** Camera perspective of a building view (a scene). */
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

/**
 * Apartment feature flags — the "Apartment type" toggles buyers filter on
 * (East Gate B2: "With big terrace", "Duplex", …). A unit may carry any
 * combination. Kept as a closed set so the filter UI and the editor share one
 * vocabulary; anything outside it is dropped on write.
 */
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

/**
 * Fixed choices for a unit's outlook, shared with listings (Property uses the
 * same orientation values) so the dashboard offers dropdowns and every write
 * path — edit, create, import — accepts exactly these.
 */
export const UNIT_ORIENTATIONS = ['north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest'] as const;

export const UNIT_VIEWS = ['sea', 'mountain', 'city', 'park', 'garden', 'street', 'courtyard', 'panoramic', 'lake', 'river'] as const;

/** Unit types offered in the dashboard (other values written before stay valid). */
export const UNIT_TYPES = ['apartment', 'studio', 'duplex', 'penthouse', 'townhouse', 'villa', 'office', 'retail', 'commercial', 'parking', 'storage'] as const;

/**
 * What a building record is: an apartment block with floors, or a zone of a
 * resort / villa project (e.g. "Villas – Phase 1") whose homes sit on one
 * level and are added without a floor step.
 */
export const BUILDING_KINDS = ['building', 'zone'] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];

/**
 * Floor kinds. Deliberately expressive because floor numbering differs across
 * the Balkans — do not assume floors start at 0 or share a naming convention.
 * The numeric `level` orders floors; the `kind` + `label` describe them.
 */
export const FLOOR_KINDS = [
  'basement',
  'ground',
  'mezzanine',
  'standard',
  'penthouse',
  'custom',
] as const;
export type FloorKind = (typeof FLOOR_KINDS)[number];

/** Resource-scoped roles a user can hold on a specific development. */
export const DEVELOPMENT_ROLES = [
  'owner',
  'manager',
  'sales_manager',
  'sales_agent',
  'editor',
  'viewer',
] as const;
export type DevelopmentRole = (typeof DEVELOPMENT_ROLES)[number];

/** Membership lifecycle. */
export const MEMBERSHIP_STATUSES = ['active', 'invited', 'revoked'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

/** Ownership-claim lifecycle for disputed/other-owner developments. */
export const CLAIM_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

/** What a visual-editor scene is attached to. */
export const SCENE_TARGET_TYPES = ['development', 'building', 'floor'] as const;
export type SceneTargetType = (typeof SCENE_TARGET_TYPES)[number];

/** What kind of door an entrance is: the main one, a side door, the car park, or a service door. */
export const ENTRANCE_KINDS = ['main', 'side', 'garage', 'service'] as const;
export type EntranceKind = (typeof ENTRANCE_KINDS)[number];

/** What a hotspot links through to. */
export const HOTSPOT_LINK_TYPES = [
  'building',
  'entrance',
  'floor',
  'unit',
  'listing',
] as const;
export type HotspotLinkType = (typeof HOTSPOT_LINK_TYPES)[number];

export const HOTSPOT_SHAPES = ['polygon', 'rect'] as const;
export type HotspotShape = (typeof HOTSPOT_SHAPES)[number];

/** Residence profile choices (modules/residences/application/residenceProfile.ts holds the rules). */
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

/** Every residence price is in euros. */
export const UNIT_CURRENCY = 'EUR' as const;

/** The builder's social profiles a residence page links to. */
export const BUILDER_SOCIAL_NETWORKS = ['facebook', 'instagram', 'linkedin', 'youtube'] as const;
export type BuilderSocialNetwork = (typeof BUILDER_SOCIAL_NETWORKS)[number];

export interface DevelopmentContactDTO {
  name?: string;
  email?: string;
  phone?: string;
}

export interface DevelopmentStatsDTO {
  buildings: number;
  units: number;
  available: number;
}

/** One line of the building specification ("Windows: triple-glazed PVC"). */
export interface ResidenceSpecDTO {
  category: SpecCategory;
  text: string;
}

/** A construction milestone; `date` is an ISO date on the first of its month. */
export interface ResidenceMilestoneDTO {
  title: string;
  date: string;
  done: boolean;
  note?: string;
  /** One of the residence's own photos. */
  photoUrl?: string;
}

/** Instalments that add up to 100%. */
export interface PaymentPlanDTO {
  steps: { label: string; percent: number }[];
  note?: string;
}

/** A place nearby and how long it takes to get there. */
export interface NearbyPlaceDTO {
  kind: NearbyKind;
  name?: string;
  minutes: number;
  mode: TravelMode;
}

/** A residence gallery photo (public: no storage key). */
export interface DevelopmentPhotoDTO {
  url: string;
  width?: number;
  height?: number;
}

/** The company building the residence, shown to buyers on the residence page. */
export interface DevelopmentBuilderDTO {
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

/** A residence (`GET /api/developments/:slug` sends `{ development, buildings }`). */
export interface DevelopmentDTO {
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
  contact?: DevelopmentContactDTO;
  /** Present once the owner has named the builder. */
  builder?: DevelopmentBuilderDTO;
  coverImage?: string;
  /** Lists only: the cover, else the first gallery photo, else the first published explorer picture. */
  previewImage?: string;
  /** Lists only: the lowest price a buyer sees on its homes (a linked sale listing's price included), when any is shown. */
  priceFrom?: number;
  /** More photos of the residence, in the owner's order (at most 15). */
  gallery?: DevelopmentPhotoDTO[];
  /** Whether buyers may send an inquiry about a unit that has no linked listing. */
  allowUnitInquiries?: boolean;
  specifications?: ResidenceSpecDTO[];
  milestones?: ResidenceMilestoneDTO[];
  paymentPlan?: PaymentPlanDTO;
  nearby?: NearbyPlaceDTO[];
  status: DevelopmentStatus;
  publishedAt?: string;
  stats: DevelopmentStatsDTO;
  createdAt: string;
  updatedAt: string;
}

/** A building or zone of a residence. */
export interface DevelopmentBuildingDTO {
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

/** `GET /api/developments/:slug/units` sends it as `summary`. */
export interface UnitsSummaryDTO {
  total: number;
  available: number;
  priceMin: number | null;
  priceMax: number | null;
  currency: string;
}
