import type { AgencyListings, Standing } from '@/src/features/my-plan';

/** The team as `GET /agencies/:id/team` answers it. Dates are ISO strings. */

export interface TeamMember {
  userId: string;
  name: string;
  standing: Standing;
  planEndsAt: string | null;
  /** Without a seat: until when they can stay. */
  leaveBy: string | null;
  daysLeft: number | null;
  /** What their own Pro adds to the shared total. */
  adds: number;
  posted: number;
}

export interface Seats { total: number; taken: number; unusedCodes: number; codesToMake: number }

export interface Team {
  runs: boolean;
  planEndsAt: string | null;
  seats: Seats;
  listings: AgencyListings;
  members: TeamMember[];
  /** Only the owner gives codes; admins see everything else. */
  canGiveCodes: boolean;
}

/** Who needs something from the owner first, then the rest by how much they posted. */
export const inOrder = (members: readonly TeamMember[]): TeamMember[] => {
  const urgency = ({ standing }: TeamMember): number => (standing === 'waiting' ? 0 : standing === 'seat' ? 1 : 2);
  return [...members].sort((a, b) => urgency(a) - urgency(b) || b.posted - a.posted || a.name.localeCompare(b.name));
};

/** A code is for somebody whose Pro ended: in the seat they have, or in a free one. */
export const canReceiveCode = ({ runs, seats, canGiveCodes }: Team, { standing }: TeamMember): boolean =>
  canGiveCodes && runs && (standing === 'seat' || (standing === 'waiting' && seats.taken < seats.total));

/** Seats that are free but have no code to invite somebody with. */
export const canMakeCodes = ({ runs, seats, canGiveCodes }: Team): boolean => canGiveCodes && runs && seats.codesToMake > 0;

/** What agents with Pro add to the agency's own amount. */
export const addedByAgents = (members: readonly TeamMember[]): number => members.reduce((sum, { adds }) => sum + adds, 0);

export const GIVE_CODE_ERRORS = {
  NO_SEAT: 'All seats are taken. An agent has to leave or buy Pro first.',
  ALREADY_HAS_CODE: 'This agent already has a code of your agency.',
  HAS_OWN_PLAN: 'This agent has their own Pro and needs no code.',
  AGENCY_SUBSCRIPTION_INACTIVE: "Your agency's plan has ended. Renew it first.",
  other: 'The code was not given. Check your connection and try again.',
} as const;
export type GiveCodeError = keyof typeof GIVE_CODE_ERRORS;

export const giveCodeErrorFrom = (error: unknown): GiveCodeError => {
  const code: unknown = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  return typeof code === 'string' && code !== 'other' && code in GIVE_CODE_ERRORS ? (code as GiveCodeError) : 'other';
};
