import type { Model } from 'mongoose';
import Agency from '../../../models/Agency';
import User from '../../../models/User';
import { AppError } from '../../../shared/http';
import { isNamed, type AchievementRecord } from '../domain/achievement';

/** Whose achievements: an agency's, or an agent's own. */
export interface AchievementOwner { kind: 'agency' | 'user'; id: string }

const MOST = 50;
type Holder = { achievements?: AchievementRecord[] };
const holders = ({ kind }: AchievementOwner): Model<Holder> => (kind === 'agency' ? Agency : User) as unknown as Model<Holder>;

export const achievementsOf = async (owner: AchievementOwner): Promise<AchievementRecord[]> =>
  (await holders(owner).findById(owner.id).select('achievements').lean<Holder>())?.achievements ?? [];

export const findAchievement = async (owner: AchievementOwner, id: string): Promise<AchievementRecord> => {
  const found = (await achievementsOf(owner)).find((record) => isNamed(record, id));
  if (!found) throw AppError.notFound('Achievement not found');
  return found;
};

/*
 * Each change touches the one achievement only. Saving the whole agency or
 * account instead fails as soon as any other, older part of it no longer
 * passes the checks, and loses what somebody else changed meanwhile.
 */
export const insertAchievement = async (owner: AchievementOwner, record: AchievementRecord): Promise<void> => {
  const { matchedCount } = await holders(owner).updateOne({ _id: owner.id, [`achievements.${MOST - 1}`]: { $exists: false } }, { $push: { achievements: record } });
  if (matchedCount) return;
  if (await holders(owner).exists({ _id: owner.id })) throw AppError.conflict('TOO_MANY_ACHIEVEMENTS', `You can show up to ${MOST} achievements. Remove one to add another.`);
  throw AppError.notFound('Account not found');
};

export const replaceAchievement = async (owner: AchievementOwner, record: AchievementRecord): Promise<void> => {
  const { matchedCount } = await holders(owner).updateOne({ _id: owner.id, 'achievements._id': record._id }, { $set: { 'achievements.$': record } });
  if (!matchedCount) throw AppError.notFound('Achievement not found');
};

export const dropAchievement = async (owner: AchievementOwner, record: AchievementRecord): Promise<void> => {
  await holders(owner).updateOne({ _id: owner.id }, { $pull: { achievements: { _id: record._id } } });
};
