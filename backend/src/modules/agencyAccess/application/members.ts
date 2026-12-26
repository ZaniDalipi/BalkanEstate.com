import type { PipelineStage } from 'mongoose';
import Agency, { type IAgency } from '../../../models/Agency';
import User from '../../../models/User';

/** Takes ids off an agency's lists and counts again, in one database step. */
const without = (keep: Record<string, unknown>): PipelineStage[] => [
  { $set: {
    agents: { $filter: { input: { $ifNull: ['$agents', []] }, as: 'id', cond: keep } },
    admins: { $filter: { input: { $ifNull: ['$admins', []] }, as: 'id', cond: keep } },
  } },
  { $set: { totalAgents: { $size: '$agents' }, 'stats.totalAgents': { $size: '$agents' } } },
];

/** A deleted account is in no agency any more; otherwise it is counted there for ever. */
export const forgetMember = async (userId: unknown): Promise<void> => {
  await Agency.updateMany(
    { $or: [{ agents: userId }, { admins: userId }] },
    without({ $ne: ['$$id', userId] }) as never,
  );
};

/** Takes accounts that no longer exist off the team, so that every page counts the same people. */
export const keepRealMembers = async (agency: IAgency): Promise<void> => {
  const real = new Set((await User.find({ _id: { $in: agency.agents } }).select('_id').lean()).map(({ _id }) => String(_id)));
  const gone = agency.agents.filter((id) => !real.has(String(id)));
  if (gone.length === 0) return;
  await Agency.updateOne({ _id: agency._id }, without({ $not: [{ $in: ['$$id', gone] }] }) as never);
  agency.agents = agency.agents.filter((id) => real.has(String(id)));
};
