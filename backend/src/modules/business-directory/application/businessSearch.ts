/** What the business directory adds to its filters: the text search, and figures for all that matches. */

import type { FilterQuery } from 'mongoose';
import BusinessListing, { type IBusinessListing } from '../infrastructure/models/BusinessListing';
import { placeSpellings } from '../../valuation';
import { textPattern } from '../../../shared/utils/textPattern';

const SEARCHED = ['name', 'description', 'services', 'customCategory', 'address', 'city', 'country'];

export function businessText(raw: unknown): FilterQuery<IBusinessListing> {
  const pattern = textPattern(raw, placeSpellings);
  return pattern ? { $or: SEARCHED.map((field) => ({ [field]: pattern })) } : {};
}

export interface BusinessCounts {
  total: number;
  businesses: number;
  individuals: number;
  categories: number;
}

export async function businessCounts(filter: FilterQuery<IBusinessListing>): Promise<BusinessCounts> {
  const rows = await BusinessListing.aggregate<{ _id: { type?: string; category?: string }; count: number }>([
    { $match: filter },
    { $group: { _id: { type: '$listingType', category: '$category' }, count: { $sum: 1 } } },
  ]);
  const sum = (type?: string) => rows.reduce((total, row) => total + (!type || row._id.type === type ? row.count : 0), 0);
  return {
    total: sum(),
    businesses: sum('business'),
    individuals: sum('individual'),
    categories: new Set(rows.map((row) => row._id.category)).size,
  };
}
