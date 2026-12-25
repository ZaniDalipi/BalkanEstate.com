/**
 * The value lists of the API contracts against the Mongoose schemas that store
 * them: a value the schema accepts but the contract does not list (or the other
 * way round) is drift between what is stored and what the clients expect.
 */
import mongoose from 'mongoose';
import Article from '../../modules/content/infrastructure/models/Article';
import Agent from '../../modules/agencies/infrastructure/models/Agent';
import User from '../../modules/users/infrastructure/models/User';
import Property from '../../modules/properties/infrastructure/models/Property';
import BusinessListing from '../../modules/business-directory/infrastructure/models/BusinessListing';
import Development from '../../modules/residences/infrastructure/models/Development';
import DevelopmentBuilding from '../../modules/residences/infrastructure/models/DevelopmentBuilding';
import DevelopmentClaim from '../../modules/residences/infrastructure/models/DevelopmentClaim';
import DevelopmentEntrance from '../../modules/residences/infrastructure/models/DevelopmentEntrance';
import DevelopmentFloor from '../../modules/residences/infrastructure/models/DevelopmentFloor';
import DevelopmentMembership from '../../modules/residences/infrastructure/models/DevelopmentMembership';
import DevelopmentScene from '../../modules/residences/infrastructure/models/DevelopmentScene';
import DevelopmentUnit from '../../modules/residences/infrastructure/models/DevelopmentUnit';
import { ARTICLE_CATEGORIES, ARTICLE_STATUSES, COVER_FITS } from '../content';
import { LICENSE_STATUSES } from '../agent';
import { GENDERS } from '../common';
import {
  AUTH_PROVIDERS, LEGACY_SUBSCRIPTION_STATUSES, SUBSCRIPTION_STATUSES, SUBSCRIPTION_TIERS, USER_ROLES,
} from '../user';
import {
  CONSTRUCTION_STATUSES, ENERGY_RATINGS, FURNISHINGS, GENERATED_VIDEO_FORMATS, HEATING_TYPES, LISTING_ROLES,
  LISTING_TYPES, ORIENTATIONS, PARKING_TYPES, PROMOTION_TIERS, PROPERTY_CONDITIONS, PROPERTY_IMAGE_TAGS,
  PROPERTY_STATUSES, PROPERTY_TYPES, RENT_PERIODS, SPACE_ITEM_KINDS, VIEW_TYPES,
} from '../property';
import {
  BUILDING_KINDS, CLAIM_STATUSES, DEVELOPMENT_CATEGORIES, DEVELOPMENT_CONSTRUCTION_STATUSES, DEVELOPMENT_ROLES,
  DEVELOPMENT_STATUSES, ENTRANCE_KINDS, FLOOR_KINDS, HOTSPOT_LINK_TYPES, HOTSPOT_SHAPES, MEMBERSHIP_STATUSES,
  NEARBY_KINDS, PRICE_VISIBILITIES, SCENE_TARGET_TYPES, SCENE_VIEW_DIRECTIONS, SPEC_CATEGORIES, TRAVEL_MODES,
  UNIT_AVAILABILITY_STATES, UNIT_VISIBILITIES,
} from '../residence';
import { BUSINESS_CATEGORIES, BUSINESS_LISTING_TYPES, BUSINESS_PAYMENT_METHODS, BUSINESS_PRICE_RANGES } from '../business';

type EnumPath = mongoose.SchemaType & {
  enumValues?: string[];
  schema?: mongoose.Schema;
  /** An array of strings keeps the item's type here. */
  caster?: { enumValues?: string[] };
};

/** The two things of a model the test reads (any model fits, whatever its document type). */
type ModelSchema = { modelName: string; schema: mongoose.Schema };

/**
 * The enum of a String path, or of an array of strings. A dotted path walks
 * into sub-documents: `images.tag` reads `tag` inside the `images` array,
 * `draft.hotspots.shape` goes two levels down.
 */
const enumOf = (model: ModelSchema, path: string): string[] => {
  let schema: mongoose.Schema | undefined = model.schema;
  // A nested plain object (`subscription.tier`) is one path; sub-documents are walked.
  let type = model.schema.path(path) as EnumPath | undefined;
  for (const part of type ? [] : path.split('.')) {
    // A String path with `enum` keeps its values in `enumValues` (not in Mongoose's types).
    type = schema?.path(part) as EnumPath | undefined;
    schema = type?.schema;
  }
  const values = type?.enumValues?.length ? type.enumValues : type?.caster?.enumValues;
  if (!values?.length) throw new Error(`${model.modelName}.${path} has no enum`);
  return values;
};

const asModel = (model: unknown) => model as ModelSchema;

describe('contract value lists match the schema enums', () => {
  it.each([
    ['Article.category', asModel(Article), 'category', ARTICLE_CATEGORIES],
    ['Article.status', asModel(Article), 'status', ARTICLE_STATUSES],
    ['Article.coverImageFit', asModel(Article), 'coverImageFit', COVER_FITS],
    ['Agent.licenseStatus', asModel(Agent), 'licenseStatus', LICENSE_STATUSES],
    ['User.gender', asModel(User), 'gender', GENDERS],
    ['User.role', asModel(User), 'role', USER_ROLES],
    ['User.availableRoles', asModel(User), 'availableRoles', USER_ROLES],
    ['User.activeRole', asModel(User), 'activeRole', USER_ROLES],
    ['User.primaryRole', asModel(User), 'primaryRole', USER_ROLES],
    ['User.provider', asModel(User), 'provider', AUTH_PROVIDERS],
    ['User.subscriptionStatus', asModel(User), 'subscriptionStatus', LEGACY_SUBSCRIPTION_STATUSES],
    ['User.subscription.tier', asModel(User), 'subscription.tier', SUBSCRIPTION_TIERS],
    ['User.subscription.status', asModel(User), 'subscription.status', SUBSCRIPTION_STATUSES],
    ['Property.propertyType', asModel(Property), 'propertyType', PROPERTY_TYPES],
    ['Property.images.tag', asModel(Property), 'images.tag', PROPERTY_IMAGE_TAGS],
    ['Property.listingType', asModel(Property), 'listingType', LISTING_TYPES],
    ['Property.status', asModel(Property), 'status', PROPERTY_STATUSES],
    ['Property.rentPeriod', asModel(Property), 'rentPeriod', RENT_PERIODS],
    ['Property.createdAsRole', asModel(Property), 'createdAsRole', LISTING_ROLES],
    ['Property.promotionTier', asModel(Property), 'promotionTier', PROMOTION_TIERS],
    ['Property.constructionStatus', asModel(Property), 'constructionStatus', CONSTRUCTION_STATUSES],
    ['Property.parkingType', asModel(Property), 'parkingType', PARKING_TYPES],
    ['Property.spaceItems.kind', asModel(Property), 'spaceItems.kind', SPACE_ITEM_KINDS],
    ['Property.furnishing', asModel(Property), 'furnishing', FURNISHINGS],
    ['Property.heatingType', asModel(Property), 'heatingType', HEATING_TYPES],
    ['Property.condition', asModel(Property), 'condition', PROPERTY_CONDITIONS],
    ['Property.viewType', asModel(Property), 'viewType', VIEW_TYPES],
    ['Property.energyRating', asModel(Property), 'energyRating', ENERGY_RATINGS],
    ['Property.orientation', asModel(Property), 'orientation', ORIENTATIONS],
    ['Property.generatedVideoFormat', asModel(Property), 'generatedVideoFormat', GENERATED_VIDEO_FORMATS],
    ['Development.category', asModel(Development), 'category', DEVELOPMENT_CATEGORIES],
    ['Development.constructionStatus', asModel(Development), 'constructionStatus', DEVELOPMENT_CONSTRUCTION_STATUSES],
    ['Development.status', asModel(Development), 'status', DEVELOPMENT_STATUSES],
    ['Development.specifications.category', asModel(Development), 'specifications.category', SPEC_CATEGORIES],
    ['Development.nearby.kind', asModel(Development), 'nearby.kind', NEARBY_KINDS],
    ['Development.nearby.mode', asModel(Development), 'nearby.mode', TRAVEL_MODES],
    ['DevelopmentBuilding.kind', asModel(DevelopmentBuilding), 'kind', BUILDING_KINDS],
    ['DevelopmentBuilding.phase', asModel(DevelopmentBuilding), 'phase', DEVELOPMENT_CONSTRUCTION_STATUSES],
    ['DevelopmentClaim.status', asModel(DevelopmentClaim), 'status', CLAIM_STATUSES],
    ['DevelopmentEntrance.kind', asModel(DevelopmentEntrance), 'kind', ENTRANCE_KINDS],
    ['DevelopmentFloor.kind', asModel(DevelopmentFloor), 'kind', FLOOR_KINDS],
    ['DevelopmentMembership.role', asModel(DevelopmentMembership), 'role', DEVELOPMENT_ROLES],
    ['DevelopmentMembership.status', asModel(DevelopmentMembership), 'status', MEMBERSHIP_STATUSES],
    ['DevelopmentScene.targetType', asModel(DevelopmentScene), 'targetType', SCENE_TARGET_TYPES],
    ['DevelopmentScene.viewDirection', asModel(DevelopmentScene), 'viewDirection', SCENE_VIEW_DIRECTIONS],
    ['DevelopmentScene.draft.hotspots.shape', asModel(DevelopmentScene), 'draft.hotspots.shape', HOTSPOT_SHAPES],
    ['DevelopmentScene.draft.hotspots.linkType', asModel(DevelopmentScene), 'draft.hotspots.linkType', HOTSPOT_LINK_TYPES],
    ['DevelopmentUnit.availability', asModel(DevelopmentUnit), 'availability', UNIT_AVAILABILITY_STATES],
    ['DevelopmentUnit.visibility', asModel(DevelopmentUnit), 'visibility', UNIT_VISIBILITIES],
    ['DevelopmentUnit.priceVisibility', asModel(DevelopmentUnit), 'priceVisibility', PRICE_VISIBILITIES],
    ['BusinessListing.listingType', asModel(BusinessListing), 'listingType', BUSINESS_LISTING_TYPES],
    ['BusinessListing.category', asModel(BusinessListing), 'category', BUSINESS_CATEGORIES],
    ['BusinessListing.priceRange', asModel(BusinessListing), 'priceRange', BUSINESS_PRICE_RANGES],
    ['BusinessListing.paymentMethods', asModel(BusinessListing), 'paymentMethods', BUSINESS_PAYMENT_METHODS],
  ] as const)('%s', (_name, model, path, list) => {
    expect(enumOf(model, path)).toEqual([...list]);
  });
});
