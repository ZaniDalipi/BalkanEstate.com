/** One page of the agent directory, filtered, searched and sorted by the database. */

import type { PipelineStage } from 'mongoose';
import Agent from '../infrastructure/models/Agent';
import { User } from '../../users/models';
import { pagingOf } from '../../../shared/utils/paging';
import { placeSpellings } from '../../valuation';
import { agentConditions, agentSort, searchedFields } from '../domain/agentConditions';
import { textPattern } from '../../../shared/utils/textPattern';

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

export async function searchAgents(query: Record<string, unknown>) {
  const { page, limit, skip } = pagingOf(query, 50);
  const pattern = textPattern(query.search, placeSpellings);
  const text = pattern ? [await textCondition(pattern, searchedFields(query.in))] : [];
  const matching: PipelineStage.Match = { $match: { $and: [...agentConditions(query), ...text] } };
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
