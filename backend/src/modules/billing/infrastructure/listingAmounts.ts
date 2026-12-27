import type { Types } from 'mongoose';
import type { AmountRule } from '../domain/listingPlan';
import ListingAmount, { type IListingAmount } from './models/ListingAmount';

const isDuplicate = (error: unknown): boolean => (error as { code?: number })?.code === 11000;

/** The amount of the period that runs now, made on first use; its limit follows the plan as staff set it. */
export const amountFor = async (
  holder: { id: unknown; kind: 'user' | 'agency' }, rule: AmountRule, now = new Date(),
): Promise<IListingAmount> => {
  const key = { holderId: holder.id, kind: rule.kind, planId: rule.planId };
  const find = () => ListingAmount.findOneAndUpdate(
    { ...key, from: { $lte: now }, until: { $gt: now } }, { $set: { limit: rule.limit } }, { new: true, sort: { until: -1 } },
  );
  const running = await find();
  if (running) return running;
  try {
    return await ListingAmount.create({ ...key, holderKind: holder.kind, from: rule.from, until: rule.until, limit: rule.limit });
  } catch (error) {
    // Made by another request at the same moment
    const made = isDuplicate(error) ? await ListingAmount.findOne({ ...key, until: rule.until }) : null;
    if (made) return made;
    throw error;
  }
};

/** Takes one place if there is one left. The check and the count are one step, so two requests never share the last. */
export const takePlace = async (amountId: unknown): Promise<boolean> => {
  const result = await ListingAmount.updateOne(
    { _id: amountId, $expr: { $lt: ['$used', { $add: ['$limit', '$extra'] }] } }, { $inc: { used: 1 } },
  );
  return result.modifiedCount === 1;
};

/** Changes how many are used, never below none. */
export const countUsed = async (amountId: Types.ObjectId | undefined, by: number): Promise<void> => {
  if (!amountId || by === 0) return;
  await ListingAmount.updateOne({ _id: amountId }, [{ $set: { used: { $max: [0, { $add: ['$used', by] }] } } }]);
};
