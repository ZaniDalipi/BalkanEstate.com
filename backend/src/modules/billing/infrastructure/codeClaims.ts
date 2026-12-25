import type mongoose from 'mongoose';
import DiscountCode from '../../../models/DiscountCode';

type Id = mongoose.Types.ObjectId | string;

/**
 * Takes one use of a code for one account, in a single database step: of two
 * requests at the same moment only one gets the last use, and an account
 * never gets a second one.
 */
export const claimCode = async (codeId: Id, userId: Id): Promise<boolean> => {
  const now = new Date();
  const result = await DiscountCode.updateOne(
    {
      _id: codeId, isActive: true, validFrom: { $lte: now }, validUntil: { $gte: now },
      usedBy: { $ne: userId }, $expr: { $lt: ['$usedCount', '$usageLimit'] },
    },
    { $inc: { usedCount: 1 }, $push: { usedBy: userId } },
  );
  return result.modifiedCount === 1;
};

/** Gives the use back when what it was taken for did not happen. */
export const releaseCode = async (codeId: Id, userId: Id): Promise<void> => {
  await DiscountCode.updateOne({ _id: codeId, usedBy: userId, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 }, $pull: { usedBy: userId } });
};
