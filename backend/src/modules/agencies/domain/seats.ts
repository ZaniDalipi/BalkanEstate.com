import type { IAgency } from '../../../models/Agency';
import { isOneOf } from '../../../shared/authorization';

/**
 * An agency's plan has five places for agents without a plan of their own: one
 * for each agent with a code, and one for each agent whose Pro ended. Agents
 * who pay for Pro themselves need none.
 */
export const DEFAULT_SEATS = 5;

/** How long somebody without a seat can take to get a plan again. */
export const LEAVE_NOTICE_DAYS = 7;

type SeatAgency = Pick<IAgency, 'agents' | 'agentCoupons' | 'agentDetails'>;

const isMember = (agency: SeatAgency, userId: unknown): boolean => isOneOf(userId, agency.agents);

export const codeOf = (agency: SeatAgency, userId: unknown) =>
  (agency.agentCoupons ?? []).find((code) => code.status === 'used' && !!code.usedBy && String(code.usedBy) === String(userId));

export const seatsTaken = (agency: SeatAgency): number =>
  (agency.agentCoupons ?? []).filter((code) => code.status === 'used' && !!code.usedBy && isMember(agency, code.usedBy)).length
  + (agency.agentDetails ?? []).filter((detail) => detail.isActive && !!detail.seat && isMember(agency, detail.userId)).length;

export const unusedCodes = (agency: SeatAgency, now = new Date()) =>
  (agency.agentCoupons ?? []).filter((code) => code.status === 'available' && new Date(code.expiresAt) > now);

/** How many codes the owner can still make: never more than there are seats left for. */
export const codesToMake = (agency: SeatAgency, seats: number, now = new Date()): number =>
  Math.max(0, seats - seatsTaken(agency) - unusedCodes(agency, now).length);

/** Unused codes there is no seat for any more, the newest first. */
export const codesWithoutSeat = (agency: SeatAgency, seats: number, now = new Date()): string[] => {
  const unused = unusedCodes(agency, now);
  const surplus = seatsTaken(agency) + unused.length - seats;
  return surplus > 0 ? unused.slice(-surplus).reverse().map(({ code }) => code) : [];
};
