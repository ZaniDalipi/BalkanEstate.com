import { encodeId } from '../../../shared/utils/idObfuscation';

/** A populated person on the leaderboard (owner or agent). */
interface LeaderboardPerson { _id?: unknown; [key: string]: unknown }

const publicId = (id: unknown): string | undefined => (id ? encodeId(String(id)) : undefined);

const person = <T extends LeaderboardPerson>(p: T | unknown): T | unknown =>
  p && typeof p === 'object' && '_id' in p ? { ...(p as T), _id: publicId((p as T)._id) } : p;

/**
 * The public leaderboard sends public ids (16 characters) for the agency, its
 * owner and its agents, never database ids. The page uses `_id` as a key and,
 * when an agency has no slug, in its link, which the agency lookup accepts.
 */
export function withPublicIds<T extends { _id?: unknown; ownerId?: unknown; agents?: unknown[] }>(agency: T): T {
  return {
    ...agency,
    _id: publicId(agency._id),
    ownerId: person(agency.ownerId),
    agents: Array.isArray(agency.agents) ? agency.agents.map(person) : agency.agents,
  };
}
