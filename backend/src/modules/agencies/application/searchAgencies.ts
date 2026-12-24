/**
 * The agency directory in a chosen order, with figures for everything that
 * matches. Listings are counted live, so the order is worked out here from a
 * light row per agency and only the page asked for is loaded in full.
 */

import type { FilterQuery, Types } from 'mongoose';
import Agency, { type IAgency } from '../infrastructure/models/Agency';
import { Property } from '../../properties/models';
import { placeSpellings } from '../../valuation';
import { compareAgencies, isAgencySort, type AgencyRow } from '../domain/agencyOrder';
import { textPattern } from '../../../shared/utils/textPattern';

const SEARCHED = ['name', 'city', 'country', 'address', 'description', 'specialties', 'specializations', 'type'];

/** Whether a request asks for one of the directory's orders; others keep the older answer. */
export const ranksAgencies = (sort: unknown): boolean => isAgencySort(sort);

/** Agencies holding the text in any searched field; everything when there is none. */
export function agencyText(raw: unknown): FilterQuery<IAgency> {
  const pattern = textPattern(raw, placeSpellings);
  return pattern ? { $or: SEARCHED.map((field) => ({ [field]: pattern })) } : {};
}

export async function searchAgencies(sort: unknown, filter: FilterQuery<IAgency>, skip: number, limit: number) {
  const matches = await Agency.find(filter).select('name agents yearsInBusiness').lean<
    { _id: Types.ObjectId; name: string; agents?: Types.ObjectId[]; yearsInBusiness?: number }[]
  >();
  const counted = await Property.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { sellerId: { $in: matches.flatMap(({ agents }) => agents ?? []) }, status: { $in: ['active', 'pending'] } } },
    { $group: { _id: '$sellerId', count: { $sum: 1 } } },
  ]);
  const listingsOf = new Map(counted.map(({ _id, count }) => [String(_id), count]));

  const rows: AgencyRow[] = matches.map(({ _id, name, agents = [], yearsInBusiness = 0 }) => ({
    id: String(_id),
    name,
    agents: agents.length,
    years: yearsInBusiness,
    properties: agents.reduce((sum, agent) => sum + (listingsOf.get(String(agent)) ?? 0), 0),
  }));
  const most = (field: 'agents' | 'years' | 'properties') => rows.reduce((max, row) => Math.max(max, row[field]), 0);
  const sum = (field: 'agents' | 'properties') => rows.reduce((total, row) => total + row[field], 0);

  return {
    ids: rows.sort(compareAgencies(sort)).slice(skip, skip + limit).map(({ id }) => id),
    total: rows.length,
    summary: {
      totalAgents: sum('agents'),
      totalProperties: sum('properties'),
      mostProperties: most('properties'),
      mostAgents: most('agents'),
      mostExperience: most('years'),
    },
  };
}
