import User from '../../../models/User';
import { isCurrentSession } from '../../identity';

/**
 * A connection outlives the short access token it was opened with, so it is
 * checked again while it is open: the account must still exist, its sessions
 * must not have been ended, and at least one signed-in device must be left.
 */
export const isSessionAlive = async (claims: { id: string; sv?: number }): Promise<boolean> => {
  const user = await User.findById(claims.id).select('sessionVersion refreshTokens.expiresAt').lean();
  if (!user || !isCurrentSession(claims, user)) return false;
  const now = new Date();
  return (user.refreshTokens ?? []).some((session) => session.expiresAt > now);
};
