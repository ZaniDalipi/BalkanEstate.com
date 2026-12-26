/** One page of the agent directory, filtered, searched and sorted by the database. */

import { Types, type PipelineStage } from 'mongoose';
import Agent from '../../../models/Agent';
import User from '../../../models/User';
import { pagingOf } from '../../../utils/paging';
import { placeSpellings } from '../../valuation';
import { agentConditions, agentSort, searchedFields, searchesPlaces } from '../domain/agentConditions';
import { placeOf, ringFor, type Place } from '../domain/nearness';
import { textPattern } from '../domain/textPattern';
import { agentDistances } from './agentsNear';
import { agentPlaces } from './directoryPlaces';
import { placeConditions } from './placeConditions';

/** Alphabetical as people read it: "Žana" next to "Zana", whatever the case. */
const READING_ORDER = { locale: 'en', strength: 1 } as const;

/** Names and home towns are on the user account. */
const withPerson: PipelineStage.Lookup = {
  $lookup: { from: User.collection.name, localField: 'userId', foreignField: '_id', as: 'person' },
};

const PERSON = 'person.';

/**
 * Agents holding the text. The people are looked up first and in one go:
 * joining every agent to their account to read a name takes several times as long.
 */
async function textCondition(pattern: RegExp, fields: string[]): Promise<Record<string, unknown>> {
  const onAgent = fields.filter((field) => !field.startsWith(PERSON)).map((field) => ({ [field]: pattern }));
  const onPerson = fields.filter((field) => field.startsWith(PERSON)).map((field) => ({ [field.slice(PERSON.length)]: pattern }));
  if (onPerson.length === 0) return { $or: onAgent };
  const accounts = await Agent.distinct('userId', { isActive: true });
  const people = await User.find({ _id: { $in: accounts }, $or: onPerson }).select('_id').lean();
  return { $or: [{ userId: { $in: people.map(({ _id }) => _id) } }, ...onAgent] };
}

type Condition = Record<string, unknown>;

/** The agents close to a place who also meet `conditions`, nearest first, and the ring they were found in. */
async function nearestFirst(place: Place, conditions: Condition[]) {
  const distances = await agentDistances(place);
  const close = [...distances.keys()].map((id) => new Types.ObjectId(id));
  const found = await Agent.find({ $and: [...conditions, { _id: { $in: close } }] }).select('_id').sort(agentSort('score')).lean();
  const metresOf = ({ _id }: { _id: unknown }) => distances.get(String(_id)) ?? Infinity;
  const ring = ringFor(found.map(metresOf));
  const ids = found.filter((agent) => metresOf(agent) <= ring).sort((a, b) => metresOf(a) - metresOf(b)).map(({ _id }) => _id);
  return { ids, radiusKm: ring / 1000 };
}

export async function searchAgents(query: Record<string, unknown>) {
  const { page, limit, skip } = pagingOf(query, 50);
  // `city` and `country` are taken by "agents near here", which also lists those around the place.
  const inPlace = await placeConditions(
    { country: query.inCountry, city: query.inCity, text: searchesPlaces(query.in) ? query.search : undefined },
    agentPlaces,
  );
  const pattern = inPlace.textIsPlace ? null : textPattern(query.search, placeSpellings);
  const text = pattern ? [await textCondition(pattern, searchedFields(query.in))] : [];
  const conditions: Condition[] = [...agentConditions(query), ...inPlace.conditions, ...text];
  const place = placeOf(query);
  const near = place && (await nearestFirst(place, conditions));
  const answer = near && { near: { radiusKm: near.radiusKm } };
  if (near && query.sort === 'nearest') {
    return { ...(await pageOf(near.ids.slice(skip, skip + limit), near.ids.length, page, limit)), ...answer };
  }

  const matching: PipelineStage.Match = { $match: near ? { _id: { $in: near.ids } } : { $and: conditions } };
  const byName = query.sort === 'name';
  const inOrder = Agent.aggregate<{ _id: unknown }>([
    matching,
    ...(byName ? [withPerson] : []),
    { $sort: agentSort(query.sort) },
    { $skip: skip },
    { $limit: limit },
    { $project: { _id: 1 } },
  ]);
  if (byName) inOrder.collation(READING_ORDER);
  const [ids, [counted]] = await Promise.all([inOrder, Agent.aggregate<{ total: number }>([matching, { $count: 'total' }])]);
  return { ...(await pageOf(ids.map(({ _id }) => _id), counted?.total ?? 0, page, limit)), ...answer };
}

/** The profiles of one page, in the order of their ids. */
async function pageOf(ids: unknown[], total: number, page: number, limit: number) {
  const found = await Agent.find({ _id: { $in: ids } })
    .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
    .populate('agencyId', 'name logo coverGradient coverImage slug type')
    .populate('testimonials.userId', 'name avatarUrl avatarOptions gender');
  const byId = new Map(found.map((agent) => [String(agent._id), agent]));

  return {
    agents: ids.flatMap((id) => byId.get(String(id)) ?? []),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

/** The whole directory in figures, whatever is searched for. */
export async function agentTotals(): Promise<{ agents: number; activeListings: number }> {
  const [totals] = await Agent.aggregate<{ agents: number; activeListings: number }>([
    { $match: { isActive: true } },
    { $group: { _id: null, agents: { $sum: 1 }, activeListings: { $sum: '$activeListings' } } },
    { $project: { _id: 0 } },
  ]);
  return totals ?? { agents: 0, activeListings: 0 };
}
