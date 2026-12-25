/**
 * Developments / Residences — the backend's rules over the shared vocabularies,
 * and the permission matrix.
 *
 * The vocabularies themselves (categories, statuses, unit and floor kinds, …)
 * are the API contract's (`contracts/residence.ts`), shared with the web app;
 * they are re-exported here so the Mongoose enums, the controllers and the
 * resource-scoped authorization middleware keep reading them from one place.
 *
 * Nothing here touches billing, subscriptions, or existing listing behaviour.
 */
import {
  DEVELOPMENT_CATEGORIES, DEVELOPMENT_CONSTRUCTION_STATUSES, DEVELOPMENT_STATUSES, UNIT_AVAILABILITY_STATES,
  UNIT_VISIBILITIES, PRICE_VISIBILITIES, SCENE_VIEW_DIRECTIONS, UNIT_FEATURES,
  UNIT_ORIENTATIONS, UNIT_VIEWS, UNIT_TYPES, UNIT_CURRENCY,
  BUILDING_KINDS, FLOOR_KINDS, DEVELOPMENT_ROLES, MEMBERSHIP_STATUSES,
  CLAIM_STATUSES, SCENE_TARGET_TYPES, ENTRANCE_KINDS, HOTSPOT_LINK_TYPES,
  HOTSPOT_SHAPES, SPEC_CATEGORIES, NEARBY_KINDS, TRAVEL_MODES,
} from '../../../contracts/residence';
import type {
  DevelopmentCategory, DevelopmentConstructionStatus, DevelopmentStatus, UnitAvailability,
  UnitVisibility, PriceVisibility, SceneViewDirection, UnitFeature,
  BuildingKind, FloorKind, DevelopmentRole, MembershipStatus,
  ClaimStatus, SceneTargetType, EntranceKind, HotspotLinkType,
  HotspotShape, SpecCategory, NearbyKind, TravelMode,
} from '../../../contracts/residence';

export {
  DEVELOPMENT_CATEGORIES, DEVELOPMENT_CONSTRUCTION_STATUSES, DEVELOPMENT_STATUSES, UNIT_AVAILABILITY_STATES,
  UNIT_VISIBILITIES, PRICE_VISIBILITIES, SCENE_VIEW_DIRECTIONS, UNIT_FEATURES,
  UNIT_ORIENTATIONS, UNIT_VIEWS, UNIT_TYPES, UNIT_CURRENCY,
  BUILDING_KINDS, FLOOR_KINDS, DEVELOPMENT_ROLES, MEMBERSHIP_STATUSES,
  CLAIM_STATUSES, SCENE_TARGET_TYPES, ENTRANCE_KINDS, HOTSPOT_LINK_TYPES,
  HOTSPOT_SHAPES, SPEC_CATEGORIES, NEARBY_KINDS, TRAVEL_MODES,
};
export type {
  DevelopmentCategory, DevelopmentConstructionStatus, DevelopmentStatus, UnitAvailability,
  UnitVisibility, PriceVisibility, SceneViewDirection, UnitFeature,
  BuildingKind, FloorKind, DevelopmentRole, MembershipStatus,
  ClaimStatus, SceneTargetType, EntranceKind, HotspotLinkType,
  HotspotShape, SpecCategory, NearbyKind, TravelMode,
};

export const isUnitVisibility = (value: unknown): value is UnitVisibility =>
  typeof value === 'string' && (UNIT_VISIBILITIES as readonly string[]).includes(value);

export const isPriceVisibility = (value: unknown): value is PriceVisibility =>
  typeof value === 'string' && (PRICE_VISIBILITIES as readonly string[]).includes(value);

export const isSceneViewDirection = (value: unknown): value is SceneViewDirection =>
  typeof value === 'string' && (SCENE_VIEW_DIRECTIONS as readonly string[]).includes(value);

/** A view key is a short slug unique per target: 'main', 'front', 'courtyard-2'. */
export const SCENE_VIEW_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const DEFAULT_SCENE_VIEW_KEY = 'main';
/** Upper bound on hotspots per view — enough for a tower of several hundred units. */
export const MAX_HOTSPOTS_PER_SCENE = 2000;
/**
 * Upper bound on vertices across one view. Validation (duplicate and
 * self-intersection checks) is quadratic per polygon, so this keeps a single
 * save or publish to a bounded amount of CPU.
 */
export const MAX_POINTS_PER_SCENE = 20000;

export const isUnitFeature = (value: unknown): value is UnitFeature =>
  typeof value === 'string' && (UNIT_FEATURES as readonly string[]).includes(value);

export const isBuildingKind = (v: unknown): v is BuildingKind =>
  typeof v === 'string' && (BUILDING_KINDS as readonly string[]).includes(v);

/** Photos a residence gallery can hold (besides its cover). */
export const DEVELOPMENT_GALLERY_MAX = 15;

/**
 * The discrete permissions the feature authorizes. Grouping every mutation
 * behind a named permission (rather than scattering role checks) keeps the
 * frontend and backend from disagreeing about who may do what.
 */
export const DEVELOPMENT_PERMISSIONS = [
  'project.edit',
  'building.manage',
  'floor.manage',
  'unit.manage',
  'listing.attach',
  'listing.detach',
  'availability.change',
  'price.change',
  'media.upload',
  'scene.edit',
  'publish',
  'team.manage',
  'lead.access',
  'ownership.transfer',
] as const;
export type DevelopmentPermission = (typeof DEVELOPMENT_PERMISSIONS)[number];

/**
 * Permission matrix. `owner` holds everything implicitly (handled in code), but
 * is listed explicitly for clarity and so the matrix can be rendered as-is in
 * the dashboard. Higher-trust roles are supersets of lower ones by intent, not
 * by inheritance — each role lists exactly what it may do.
 */
export const ROLE_PERMISSIONS: Record<DevelopmentRole, readonly DevelopmentPermission[]> = {
  owner: [...DEVELOPMENT_PERMISSIONS],
  manager: [
    'project.edit',
    'building.manage',
    'floor.manage',
    'unit.manage',
    'listing.attach',
    'listing.detach',
    'availability.change',
    'price.change',
    'media.upload',
    'scene.edit',
    'publish',
    'team.manage',
    'lead.access',
  ],
  sales_manager: [
    'unit.manage',
    'listing.attach',
    'listing.detach',
    'availability.change',
    'price.change',
    'media.upload',
    'lead.access',
  ],
  sales_agent: [
    'listing.attach',
    'listing.detach',
    'availability.change',
    'lead.access',
  ],
  editor: [
    'project.edit',
    'building.manage',
    'floor.manage',
    'unit.manage',
    'media.upload',
    'scene.edit',
  ],
  viewer: [],
} as const;

/**
 * Whether a development role grants a permission. `owner` always does; every
 * other role is checked against the matrix above.
 */
export const roleHasPermission = (
  role: DevelopmentRole,
  permission: DevelopmentPermission
): boolean => {
  if (role === 'owner') return true;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
};

export const isDevelopmentRole = (value: unknown): value is DevelopmentRole =>
  typeof value === 'string' && (DEVELOPMENT_ROLES as readonly string[]).includes(value);

export const isUnitAvailability = (value: unknown): value is UnitAvailability =>
  typeof value === 'string' &&
  (UNIT_AVAILABILITY_STATES as readonly string[]).includes(value);

