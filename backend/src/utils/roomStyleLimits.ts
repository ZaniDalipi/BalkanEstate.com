import { readQuota } from './monthlyQuota';
import { hasMoreThanFree, resolvePlanLimit } from './planLimits';

export interface RoomStyleUsageStats {
  used: number;
  limit: number;
  remaining: number; // -1 when unlimited
  resetDate: Date;
  isPremium: boolean;
}

/** A user's room-style usage this month and the limit of their real plan. */
export const getRoomStyleUsageStats = async (user: any): Promise<RoomStyleUsageStats> => {
  const limit = await resolvePlanLimit(user, 'ROOM_STYLES');
  const { used, resetDate } = readQuota(user, 'roomStyleUsage');
  return {
    used,
    limit,
    remaining: limit === -1 ? -1 : Math.max(0, limit - used),
    resetDate,
    isPremium: await hasMoreThanFree(user, 'ROOM_STYLES'),
  };
};
