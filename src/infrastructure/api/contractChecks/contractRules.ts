/**
 * What the development-time response check knows about the API contracts: how
 * to recognise each kind of record in a response, and which of its fields must
 * hold a value from a contract list (or match an id pattern). Only the runtime
 * parts of the contracts can be checked; their types are checked by the compiler.
 */
import { GENDERS } from '@/backend/src/contracts/common';
import { ARTICLE_CATEGORIES, ARTICLE_STATUSES, COVER_FITS } from '@/backend/src/contracts/content';
import { LICENSE_STATUSES } from '@/backend/src/contracts/agent';
import {
  BUSINESS_CATEGORIES, BUSINESS_LISTING_TYPES, BUSINESS_PAYMENT_METHODS, BUSINESS_PRICE_RANGES,
} from '@/backend/src/contracts/business';
import { PUBLIC_ID_PATTERN } from '@/backend/src/contracts/ids';
import {
  CONSTRUCTION_STATUSES, ENERGY_RATINGS, FURNISHINGS, GENERATED_VIDEO_FORMATS, HEATING_TYPES, LISTING_ROLES,
  LISTING_TYPES, ORIENTATIONS, PARKING_TYPES, PROMOTION_TIERS, PROPERTY_CONDITIONS, PROPERTY_IMAGE_TAGS,
  PROPERTY_STATUSES, PROPERTY_TYPES, RENT_PERIODS, SPACE_ITEM_KINDS, VIEW_TYPES,
} from '@/backend/src/contracts/property';
import {
  BUILDING_KINDS, DEVELOPMENT_CATEGORIES, DEVELOPMENT_CONSTRUCTION_STATUSES, DEVELOPMENT_STATUSES,
  UNIT_AVAILABILITY_STATES,
} from '@/backend/src/contracts/residence';
import { SUBSCRIPTION_STATUSES, SUBSCRIPTION_TIERS, USER_ROLES } from '@/backend/src/contracts/user';

/** A field rule: `path` is a key, `a.b` a nested key, `a[].b` a key in each item of an array. */
export type FieldRule =
  | { path: string; oneOf: readonly string[]; list: string }
  | { path: string; matches: RegExp; list: string };

export interface RecordRule {
  /** The record's name in a warning ("listing", "article", …). */
  kind: string;
  /** True for an object that is this kind of record. */
  is: (record: Record<string, unknown>) => boolean;
  fields: FieldRule[];
}

const has = (record: Record<string, unknown>, ...keys: string[]) => keys.every((key) => key in record);
const oneOf = (path: string, values: readonly string[], list: string): FieldRule => ({ path, oneOf: values, list });

export const CONTRACT_RULES: RecordRule[] = [
  {
    kind: 'listing',
    is: (r) => has(r, 'propertyType', 'price'),
    fields: [
      { path: 'id', matches: PUBLIC_ID_PATTERN, list: 'PUBLIC_ID_PATTERN' },
      oneOf('propertyType', PROPERTY_TYPES, 'PROPERTY_TYPES'),
      oneOf('listingType', LISTING_TYPES, 'LISTING_TYPES'),
      oneOf('status', PROPERTY_STATUSES, 'PROPERTY_STATUSES'),
      oneOf('rentPeriod', RENT_PERIODS, 'RENT_PERIODS'),
      oneOf('createdAsRole', LISTING_ROLES, 'LISTING_ROLES'),
      oneOf('promotionTier', PROMOTION_TIERS, 'PROMOTION_TIERS'),
      oneOf('constructionStatus', CONSTRUCTION_STATUSES, 'CONSTRUCTION_STATUSES'),
      oneOf('parkingType', PARKING_TYPES, 'PARKING_TYPES'),
      oneOf('furnishing', FURNISHINGS, 'FURNISHINGS'),
      oneOf('heatingType', HEATING_TYPES, 'HEATING_TYPES'),
      oneOf('condition', PROPERTY_CONDITIONS, 'PROPERTY_CONDITIONS'),
      oneOf('viewType', VIEW_TYPES, 'VIEW_TYPES'),
      oneOf('energyRating', ENERGY_RATINGS, 'ENERGY_RATINGS'),
      oneOf('orientation', ORIENTATIONS, 'ORIENTATIONS'),
      oneOf('generatedVideoFormat', GENERATED_VIDEO_FORMATS, 'GENERATED_VIDEO_FORMATS'),
      oneOf('images[].tag', PROPERTY_IMAGE_TAGS, 'PROPERTY_IMAGE_TAGS'),
      oneOf('spaceItems[].kind', SPACE_ITEM_KINDS, 'SPACE_ITEM_KINDS'),
    ],
  },
  {
    kind: 'article',
    is: (r) => has(r, 'slug', 'excerpt', 'category'),
    fields: [
      oneOf('category', ARTICLE_CATEGORIES, 'ARTICLE_CATEGORIES'),
      oneOf('status', ARTICLE_STATUSES, 'ARTICLE_STATUSES'),
      oneOf('coverImageFit', COVER_FITS, 'COVER_FITS'),
      oneOf('author.gender', GENDERS, 'GENDERS'),
    ],
  },
  {
    kind: 'agent',
    is: (r) => has(r, 'licenseStatus'),
    fields: [oneOf('licenseStatus', LICENSE_STATUSES, 'LICENSE_STATUSES')],
  },
  {
    kind: 'user',
    is: (r) => has(r, 'email', 'role'),
    fields: [
      oneOf('role', USER_ROLES, 'USER_ROLES'),
      oneOf('activeRole', USER_ROLES, 'USER_ROLES'),
      oneOf('availableRoles[]', USER_ROLES, 'USER_ROLES'),
      oneOf('gender', GENDERS, 'GENDERS'),
      oneOf('subscription.tier', SUBSCRIPTION_TIERS, 'SUBSCRIPTION_TIERS'),
      oneOf('subscription.status', SUBSCRIPTION_STATUSES, 'SUBSCRIPTION_STATUSES'),
    ],
  },
  {
    kind: 'residence',
    is: (r) => has(r, 'ownerType', 'category', 'slug'),
    fields: [
      oneOf('category', DEVELOPMENT_CATEGORIES, 'DEVELOPMENT_CATEGORIES'),
      oneOf('constructionStatus', DEVELOPMENT_CONSTRUCTION_STATUSES, 'DEVELOPMENT_CONSTRUCTION_STATUSES'),
      oneOf('status', DEVELOPMENT_STATUSES, 'DEVELOPMENT_STATUSES'),
    ],
  },
  {
    kind: 'residence building',
    is: (r) => has(r, 'developmentId', 'order', 'slug') && !('floorId' in r),
    fields: [oneOf('kind', BUILDING_KINDS, 'BUILDING_KINDS')],
  },
  {
    kind: 'residence unit',
    is: (r) => has(r, 'unitNumber', 'availability'),
    fields: [oneOf('availability', UNIT_AVAILABILITY_STATES, 'UNIT_AVAILABILITY_STATES')],
  },
  {
    kind: 'business listing',
    is: (r) => has(r, 'contactPhone', 'category', 'services'),
    fields: [
      oneOf('category', BUSINESS_CATEGORIES, 'BUSINESS_CATEGORIES'),
      oneOf('listingType', BUSINESS_LISTING_TYPES, 'BUSINESS_LISTING_TYPES'),
      oneOf('priceRange', BUSINESS_PRICE_RANGES, 'BUSINESS_PRICE_RANGES'),
      oneOf('paymentMethods[]', BUSINESS_PAYMENT_METHODS, 'BUSINESS_PAYMENT_METHODS'),
    ],
  },
];
