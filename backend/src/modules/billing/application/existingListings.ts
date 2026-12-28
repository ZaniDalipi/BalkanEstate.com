import { ownListingRule } from '../domain/listingPlan';
import { agencyPlanEnded, onlineFull } from '../domain/listingRefusal';
import { countUsed } from '../infrastructure/listingAmounts';
import ListingBooking from '../infrastructure/models/ListingBooking';
import { ONLINE_STATUSES, settleOnlinePlace, takeOnlinePlace } from '../infrastructure/onlinePlaces';
import { holderOf } from './holderOf';
import { reserveListing, sideOf, type PostingRole, type Reservation, type Seller } from './listingAllowance';

/** Places for listings that exist already: going online again, another status, another role. */

/** Nothing to book. */
export const FREE_PASS: Reservation = { ok: true, keep: async () => undefined, release: async () => undefined };

export interface ExistingListing { _id: unknown; sellerId: unknown; status?: string; createdAsRole?: string }

const roleOf = (listing: ExistingListing): PostingRole => (listing.createdAsRole === 'private_seller' ? 'private_seller' : 'agent');

/** A listing from before places were counted; a draft was never online, so it has not taken one. */
const tookPlace = async (listing: ExistingListing): Promise<boolean> =>
  ['sold', 'rented'].includes(listing.status ?? '') || !!(await ListingBooking.exists({ listingId: listing._id }));

/**
 * Puts an existing listing online again. A listing takes a place once: with a
 * plan it is not counted again, on the free plan there has to be room for it.
 */
export const reserveOnlineAgain = async (listing: ExistingListing): Promise<Reservation> => {
  if (ONLINE_STATUSES.includes(listing.status ?? '')) return FREE_PASS;
  const seller = { _id: listing.sellerId } as Seller;
  const role = roleOf(listing);
  if (!(await tookPlace(listing))) return reserveListing(seller, role, listing._id);

  const holder = await holderOf(seller);
  if (sideOf(holder, role) === 'agency') return holder.membership!.runs ? FREE_PASS : { ok: false, refusal: agencyPlanEnded() };
  const rule = ownListingRule(holder);
  if (rule.type === 'amount') return FREE_PASS;
  const online = await takeOnlinePlace(holder.userId, listing._id, rule);
  if (online.ok === false) return { ok: false, refusal: onlineFull(rule, online.online) };
  const settle = () => settleOnlinePlace(holder.userId, listing._id);
  return { ok: true, keep: settle, release: settle };
};

/** Moves a listing between private and agency. A listing that is not online takes its place when it goes online. */
export const reserveMove = async (listing: ExistingListing, to: PostingRole): Promise<Reservation> => {
  const seller = { _id: listing.sellerId } as Seller;
  const holder = await holderOf(seller);
  if (sideOf(holder, roleOf(listing)) === sideOf(holder, to)) return FREE_PASS;
  if (ONLINE_STATUSES.includes(listing.status ?? '')) return reserveListing(seller, to, listing._id);
  await countUsed((await ListingBooking.findOneAndDelete({ listingId: listing._id }))?.amountId, -1);
  return FREE_PASS;
};

/**
 * A listing gets another status. Offline is always possible. One that goes from
 * a draft straight to sold still counts, so that it cannot go online uncounted.
 */
export const reserveStatus = async (listing: ExistingListing, to: string): Promise<Reservation> => {
  if (to === 'draft' || to === listing.status) return FREE_PASS;
  if (ONLINE_STATUSES.includes(to)) return reserveOnlineAgain(listing);
  if (listing.status !== 'draft' || await tookPlace(listing)) return FREE_PASS;
  const seller = { _id: listing.sellerId } as Seller;
  const holder = await holderOf(seller);
  const counted = sideOf(holder, roleOf(listing)) === 'agency' || ownListingRule(holder).type === 'amount';
  return counted ? reserveListing(seller, roleOf(listing), listing._id) : FREE_PASS;
};
