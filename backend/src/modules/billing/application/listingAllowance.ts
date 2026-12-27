import type { Types } from 'mongoose';
import Property from '../../../models/Property';
import type { IUser } from '../../../models/User';
import { ownListingRule, type AmountRule } from '../domain/listingPlan';
import { poolTotal } from '../domain/listingPool';
import { agencyPlanEnded, agencyTotalUsedUp, amountUsedUp, onlineFull, type ListingRefusal } from '../domain/listingRefusal';
import { amountFor, countUsed, takePlace } from '../infrastructure/listingAmounts';
import ListingBooking, { type BookingSide, type IListingBooking } from '../infrastructure/models/ListingBooking';
import { ONLINE_STATUSES, settleOnlinePlace, takeOnlinePlace } from '../infrastructure/onlinePlaces';
import { poolAgency, poolOf, settleYear } from './agencyPool';
import { holderOf, type HolderAccount } from './holderOf';

export type PostingRole = 'agent' | 'private_seller';

export type Reservation =
  | { ok: true; /** The listing is saved. */ keep: () => Promise<void>; /** It was not: the place is free again. */ release: () => Promise<void> }
  | { ok: false; refusal: ListingRefusal };

interface Place { side: BookingSide; amountId?: Types.ObjectId; agencyId?: string }
type Taken = { ok: true; place: Place } | { ok: false; refusal: ListingRefusal };

type Seller = Pick<IUser, '_id'>;

const sideOf = (holder: HolderAccount, role: PostingRole): BookingSide => (holder.membership && role === 'agent' ? 'agency' : 'own');

const takeFromAgency = async (agencyId: string): Promise<Taken> => {
  const agency = await poolAgency(agencyId);
  const amounts = agency ? await poolOf(agency) : [];
  if (amounts.length === 0) return { ok: false, refusal: agencyPlanEnded() };
  for (const amount of amounts) {
    if (await takePlace(amount.id)) return { ok: true, place: { side: 'agency', agencyId, amountId: amount.id as unknown as Types.ObjectId } };
  }
  const renewsAt = amounts.find(({ broughtBy }) => broughtBy === null)?.until ?? new Date();
  return { ok: false, refusal: agencyTotalUsedUp(poolTotal(amounts).limit, renewsAt) };
};

const takeFromAmount = async (holder: HolderAccount, rule: AmountRule): Promise<Taken> => {
  const amount = await amountFor({ id: holder.userId, kind: 'user' }, rule);
  // For themselves again after an agency: their own posts there count first
  if (rule.kind === 'year') await settleYear(amount);
  if (await takePlace(amount._id)) return { ok: true, place: { side: 'own', amountId: amount._id as Types.ObjectId } };
  return { ok: false, refusal: amountUsedUp(rule, amount.limit + amount.extra, 'pro') };
};

const takeOwn = async (holder: HolderAccount, listingId: unknown): Promise<Taken> => {
  const rule = ownListingRule(holder);
  if (rule.type === 'amount') return takeFromAmount(holder, rule);
  const online = await takeOnlinePlace(holder.userId, listingId, rule);
  return online.ok === false ? { ok: false, refusal: onlineFull(rule, online.online) } : { ok: true, place: { side: 'own' } };
};

const take = (holder: HolderAccount, role: PostingRole, listingId: unknown): Promise<Taken> =>
  (sideOf(holder, role) === 'agency' ? takeFromAgency(holder.membership!.agencyId) : takeOwn(holder, listingId));

const giveBack = async (userId: unknown, listingId: unknown, place: Place): Promise<void> => {
  await countUsed(place.amountId, -1);
  if (!place.amountId) await settleOnlinePlace(userId, listingId);
};

/** Books the place, in exchange for the one the listing had before, if any. */
const book = async (seller: Seller, listingId: unknown, place: Place): Promise<IListingBooking | null> => ListingBooking.findOneAndUpdate(
  { listingId },
  {
    $set: { postedBy: seller._id, side: place.side, bookedAt: new Date(), ...(place.amountId ? { amountId: place.amountId } : {}), ...(place.agencyId ? { agencyId: place.agencyId } : {}) },
    $unset: { ...(place.amountId ? {} : { amountId: 1 }), ...(place.agencyId ? {} : { agencyId: 1 }) },
  },
  { upsert: true, new: false },
);

const restore = async (listingId: unknown, before: IListingBooking | null): Promise<void> => {
  if (!before) { await ListingBooking.deleteOne({ listingId }); return; }
  const { postedBy, side, agencyId, amountId, bookedAt } = before;
  await ListingBooking.replaceOne({ listingId }, {
    listingId, postedBy, side, bookedAt, ...(agencyId ? { agencyId } : {}), ...(amountId ? { amountId } : {}),
  }, { upsert: true });
  await countUsed(amountId, 1);
};

/**
 * Takes one place for a listing, or says why there is none and what would help.
 * The place a listing had before is free again, so moving it counts once.
 */
export const reserveListing = async (seller: Seller, role: PostingRole, listingId: unknown): Promise<Reservation> => {
  const taken = await take(await holderOf(seller), role, listingId);
  if (taken.ok === false) return taken;
  try {
    const before = await book(seller, listingId, taken.place);
    await countUsed(before?.amountId, -1);
    return {
      ok: true,
      keep: () => settleOnlinePlace(seller._id, listingId),
      release: async () => { await giveBack(seller._id, listingId, taken.place); await restore(listingId, before); },
    };
  } catch (error) {
    await giveBack(seller._id, listingId, taken.place);
    throw error;
  }
};

const FREE_PASS: Reservation = { ok: true, keep: async () => undefined, release: async () => undefined };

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

/** For listings loaded by id. */
export const reserveOnlineAgainById = async (listingId: unknown): Promise<Reservation> => {
  const listing = await Property.findById(listingId).select('sellerId status createdAsRole').lean();
  return listing ? reserveOnlineAgain(listing) : FREE_PASS;
};
