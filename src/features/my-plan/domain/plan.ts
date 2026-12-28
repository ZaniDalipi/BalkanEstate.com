/** What somebody has now, as `GET /my-plan` answers it. Dates are ISO strings. */

export interface OwnListings { per: 'month' | 'year' | 'online'; limit: number; used: number; left: number; renewsAt: string | null }
export interface AgencyListings { limit: number; used: number; left: number; runs: boolean; renewsAt: string | null }

/** Why they are in their agency: they run it, pay Pro, have its code, have a seat without a plan, or wait without one. */
export type Standing = 'owner' | 'pro' | 'code' | 'seat' | 'waiting';

export interface Membership {
  agencyId: string;
  name: string;
  standing: Standing;
  /** The agency's own plan runs. */
  runs: boolean;
  leaveBy: string | null;
  daysLeft: number | null;
}

/** Their plan ended: how many listings will be hidden, and when. */
export interface Hiding { hideOn: string; limit: number; online: number; toHide: number; keep: string[]; counts: 'private' | 'all' }

export interface MyPlan {
  listings: { own: OwnListings; agency: AgencyListings | null };
  membership: Membership | null;
  hiding: Hiding | null;
}

export type PostingRole = 'agent' | 'private_seller';

export type Side = { of: 'own'; amount: OwnListings } | { of: 'agency'; amount: AgencyListings };

/** Posted as an agent in an agency, a listing counts for the agency; anything else for the person. */
export const sideOf = ({ listings }: MyPlan, role: PostingRole): Side =>
  (role === 'agent' && listings.agency ? { of: 'agency', amount: listings.agency } : { of: 'own', amount: listings.own });

/** No more listings can be posted on this side now. */
export const isUsedUp = (side: Side): boolean => side.amount.left <= 0 || (side.of === 'agency' && !side.amount.runs);

/** Only a year's amount can be raised by the team; a month starts again soon, and the free number is fixed. */
export const canAskForMore = (side: Side): boolean => (side.of === 'agency' ? side.amount.runs : side.amount.per === 'year');

/** Close to the end: 80% used. */
export const isNearlyUsedUp = ({ amount }: Side): boolean => amount.limit > 0 && amount.used / amount.limit >= 0.8;
