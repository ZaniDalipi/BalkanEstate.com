import User from '../infrastructure/models/User';
import { apiLogger } from '../../../infrastructure/logging/logger';

/** The user fields that count what an account used of an AI feature this month. */
export type QuotaField = 'neighborhoodInsights' | 'aiMessagesUsage' | 'imageDescriptionUsage' | 'roomStyleUsage';

export const UNLIMITED = -1;

/** Start of next month at midnight, when the monthly counters go back to 0. */
export const getNextMonthStart = (): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1);
};

export interface QuotaUse {
  used: number;
  resetDate: Date;
}

/** What a loaded user has used, reading a counter from an earlier month as 0. Changes nothing. */
export const readQuota = (
  user: Partial<Record<QuotaField, { monthlyCount: number; monthResetDate: Date }>>,
  field: QuotaField
): QuotaUse => {
  const counter = user[field];
  if (!counter?.monthResetDate || new Date(counter.monthResetDate) <= new Date()) {
    return { used: 0, resetDate: getNextMonthStart() };
  }
  return { used: counter.monthlyCount ?? 0, resetDate: counter.monthResetDate };
};

export interface Quota {
  userId: string;
  field: QuotaField;
  /** Uses per month, or UNLIMITED. */
  limit: number;
  /** How many uses this request takes; 1 unless given. */
  amount?: number;
}

/**
 * Take the uses in one database step that checks and counts together. Checking
 * first and counting later would let requests sent at the same moment all pass
 * on the same last free use.
 */
const take = async ({ userId, field, limit, amount = 1 }: Quota): Promise<{ ok: boolean } & QuotaUse> => {
  const count = `${field}.monthlyCount`;
  const reset = `${field}.monthResetDate`;
  // `$not $gt` also matches an account that has no counter yet.
  await User.updateOne(
    { _id: userId, [reset]: { $not: { $gt: new Date() } } },
    { $set: { [count]: 0, [reset]: getNextMonthStart() } }
  );
  const taken = await User.findOneAndUpdate(
    { _id: userId, [count]: { $lte: limit - amount } },
    { $inc: { [count]: amount } },
    { new: true }
  ).select(field).lean();
  if (taken) return { ok: true, ...readQuota(taken, field) };

  const user = await User.findById(userId).select(field).lean();
  return { ok: false, ...readQuota(user ?? {}, field) };
};

const giveBack = async ({ userId, field, amount = 1 }: Quota): Promise<void> => {
  const count = `${field}.monthlyCount`;
  try {
    await User.updateOne({ _id: userId, [count]: { $gte: amount } }, { $inc: { [count]: -amount } });
  } catch (error) {
    apiLogger.error(`Could not give back ${field}: ${error instanceof Error ? error.message : String(error)}`);
  }
};

export type QuotaResult<T> = ({ ok: true; value: T } & QuotaUse) | ({ ok: false } & QuotaUse);

/**
 * Run `work` if the account has enough uses left. The uses are taken before it
 * starts and given back if it throws, so a failure costs the user nothing.
 * Unlimited accounts are not counted.
 */
export const withMonthlyQuota = async <T>(quota: Quota, work: () => Promise<T>): Promise<QuotaResult<T>> => {
  if (quota.limit === UNLIMITED) {
    return { ok: true, value: await work(), used: 0, resetDate: getNextMonthStart() };
  }
  const { ok, ...use } = await take(quota);
  if (!ok) return { ok: false, ...use };
  try {
    return { ok: true, value: await work(), ...use };
  } catch (error) {
    await giveBack(quota);
    throw error;
  }
};
