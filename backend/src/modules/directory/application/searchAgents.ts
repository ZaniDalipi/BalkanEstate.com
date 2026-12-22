/** One page of the agent directory, filtered, searched and sorted by the database. */

import type { PipelineStage } from 'mongoose';
import Agent from '../../../models/Agent';
import User from '../../../models/User';
import { placeSpellings } from '../../valuation';
import { agentConditions, agentSort, searchedFields } from '../domain/agentConditions';
import { pagingOf } from '../domain/paging';
import { textPattern } from '../domain/textPattern';

/** Alphabetical as people read it: "Žana" next to "Zana", whatever the case. */
const READING_ORDER = { locale: 'en', strength: 1 } as const;

/** Names and home towns are on the user account. */
const withPerson: PipelineStage.Lookup = {
  $lookup: { from: User.collection.name, localField: 'userId', foreignField: '_id', as: 'person' },
};

export async function searchAgents(query: Record<string, unknown>) {
  const { page, limit, skip } = pagingOf(query, 50);
  const conditions: PipelineStage.Match = { $match: { $and: agentConditions(query) } };
  const pattern = textPattern(query.search, placeSpellings);
  const matching: PipelineStage[] = pattern
    ? [conditions, withPerson, { $match: { $or: searchedFields(query.in).map((field) => ({ [field]: pattern })) } }]
    : [conditions];
  const byName = query.sort === 'name';

  const inOrder = Agent.aggregate<{ _id: unknown }>([
    ...matching,
    ...(byName && !pattern ? [withPerson] : []),
    { $sort: agentSort(query.sort) },
    { $skip: skip },
    { $limit: limit },
    { $project: { _id: 1 } },
  ]);
  if (byName) inOrder.collation(READING_ORDER);
  const [ids, [counted]] = await Promise.all([inOrder, Agent.aggregate<{ total: number }>([...matching, { $count: 'total' }])]);

  const found = await Agent.find({ _id: { $in: ids.map(({ _id }) => _id) } })
    .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
    .populate('agencyId', 'name logo coverGradient coverImage slug type')
    .populate('testimonials.userId', 'name avatarUrl avatarOptions gender');
  const byId = new Map(found.map((agent) => [String(agent._id), agent]));
  const total = counted?.total ?? 0;

  return {
    agents: ids.flatMap(({ _id }) => byId.get(String(_id)) ?? []),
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
