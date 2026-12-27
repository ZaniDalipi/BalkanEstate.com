import type { Request } from 'express';
import User, { type IUser } from '../../../models/User';

const KEPT = 100;

/**
 * Adds a sign-in to the list the person sees in their account. The database
 * appends it: saving the whole list back clashes when two sign-ins of one
 * account arrive at the same moment.
 */
export const recordSignIn = async (user: Pick<IUser, '_id'>, req: Request, failureReason?: string): Promise<void> => {
  const userAgent = req.headers['user-agent'] || 'unknown';
  const entry = {
    timestamp: new Date(),
    success: !failureReason,
    ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent,
    deviceInfo: userAgent,
    ...(failureReason ? { failureReason } : {}),
  };
  await User.updateOne({ _id: user._id }, { $push: { loginHistory: { $each: [entry], $slice: -KEPT } } });
};
