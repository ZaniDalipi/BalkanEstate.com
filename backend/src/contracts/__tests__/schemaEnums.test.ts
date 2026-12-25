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
import { ARTICLE_CATEGORIES, ARTICLE_STATUSES, COVER_FITS } from '../content';
import { LICENSE_STATUSES } from '../agent';
import { GENDERS } from '../common';
import {
  CONSTRUCTION_STATUSES, ENERGY_RATINGS, FURNISHINGS, GENERATED_VIDEO_FORMATS, HEATING_TYPES, LISTING_ROLES,
  LISTING_TYPES, ORIENTATIONS, PARKING_TYPES, PROMOTION_TIERS, PROPERTY_CONDITIONS, PROPERTY_IMAGE_TAGS,
  PROPERTY_STATUSES, PROPERTY_TYPES, RENT_PERIODS, SPACE_ITEM_KINDS, VIEW_TYPES,
} from '../property';

type EnumPath = mongoose.SchemaType & { enumValues?: string[]; schema?: mongoose.Schema };

/** The enum of a String path; `images.tag` reads `tag` inside the `images` sub-documents. */
const enumOf = (model: mongoose.Model<never>, path: string): string[] => {
  const [outer, inner] = path.split('.');
  const outerType = model.schema.path(outer) as EnumPath | undefined;
  // A String path with `enum` keeps its values in `enumValues` (not in Mongoose's types).
  const type = inner ? (outerType?.schema?.path(inner) as EnumPath | undefined) : outerType;
  if (!type?.enumValues?.length) throw new Error(`${model.modelName}.${path} has no enum`);
  return type.enumValues;
};

const asModel = (model: unknown) => model as mongoose.Model<never>;

describe('contract value lists match the schema enums', () => {
  it.each([
    ['Article.category', asModel(Article), 'category', ARTICLE_CATEGORIES],
    ['Article.status', asModel(Article), 'status', ARTICLE_STATUSES],
    ['Article.coverImageFit', asModel(Article), 'coverImageFit', COVER_FITS],
    ['Agent.licenseStatus', asModel(Agent), 'licenseStatus', LICENSE_STATUSES],
    ['User.gender', asModel(User), 'gender', GENDERS],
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
  ] as const)('%s', (_name, model, path, list) => {
    expect(enumOf(model, path)).toEqual([...list]);
  });
});
