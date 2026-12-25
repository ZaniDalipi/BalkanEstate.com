/**
 * The value lists of the API contracts against the Mongoose schemas that store
 * them: a value the schema accepts but the contract does not list (or the other
 * way round) is drift between what is stored and what the clients expect.
 */
import mongoose from 'mongoose';
import Article from '../../modules/content/infrastructure/models/Article';
import Agent from '../../modules/agencies/infrastructure/models/Agent';
import User from '../../modules/users/infrastructure/models/User';
import { ARTICLE_CATEGORIES, ARTICLE_STATUSES, COVER_FITS } from '../content';
import { LICENSE_STATUSES } from '../agent';
import { GENDERS } from '../common';

const enumOf = (model: mongoose.Model<never>, path: string): string[] => {
  // A String path with `enum` keeps its values in `enumValues` (not in Mongoose's types).
  const type = model.schema.path(path) as (mongoose.SchemaType & { enumValues?: string[] }) | undefined;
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
  ] as const)('%s', (_name, model, path, list) => {
    expect(enumOf(model, path)).toEqual([...list]);
  });
});
