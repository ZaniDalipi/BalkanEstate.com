/** Plans as the server answers them, for tests. */
import type { AgencyListings, Membership, MyPlan, OwnListings } from '../domain/plan';

export const RENEWS = '2027-01-20T12:00:00.000Z';

export const own = (per: OwnListings['per'], limit: number, used: number): OwnListings =>
  ({ per, limit, used, left: Math.max(0, limit - used), renewsAt: per === 'online' ? null : RENEWS });

export const shared = (limit: number, used: number, runs = true): AgencyListings => ({ limit, used, left: Math.max(0, limit - used), runs, renewsAt: runs ? RENEWS : null });

export const member = (standing: Membership['standing'], more: Partial<Membership> = {}): Membership =>
  ({ agencyId: 'a', name: 'Adria Homes', standing, runs: true, leaveBy: null, daysLeft: null, ...more });

export const planWith = (listings: MyPlan['listings'], more: Partial<MyPlan> = {}): MyPlan => ({ listings, membership: null, hiding: null, ...more });
