import { sameId } from '../../../shared/authorization';

interface MemberRecord { userId: unknown; joinedAt?: Date; isActive?: boolean; couponCode?: string }

/** The latest record of somebody's membership: a person who left and came back can have several. */
export const memberRecord = <T extends MemberRecord>(records: readonly T[] | null | undefined, userId: unknown): T | undefined =>
  (records ?? [])
    .filter((record) => sameId(record.userId, userId))
    .reduce<T | undefined>((latest, record) => (!latest || Number(record.joinedAt ?? 0) >= Number(latest.joinedAt ?? 0) ? record : latest), undefined);
