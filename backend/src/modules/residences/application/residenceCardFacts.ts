/**
 * What a residence card says (homes available, "From €X"), counted the way
 * the residence's own page counts them: each apartment's status follows its
 * linked listings (a sold listing sells the unit), and its price is its
 * linked sale listing's, else its own public price.
 */
import mongoose from 'mongoose';
import DevelopmentUnit from '../infrastructure/models/DevelopmentUnit';
import { Property } from '../../properties/models';
import { resolveEffectiveAvailability } from '../domain/unitAvailability';
import { listingUnitFacts, type ListingFactsSource } from '../domain/unitListingMedia';

/** Unit types that are not a home (sold alongside one, or a business space). Mirrors the frontend's residenceStory. */
const NOT_A_HOME = new Set(['parking', 'storage', 'office', 'retail', 'commercial']);

export interface CardUnit {
  developmentId: unknown;
  unitType?: string;
  availability: string;
  listingIds?: unknown[];
  primaryListingId?: unknown;
  price?: number;
  priceVisibility?: string;
}

export type CardListing = { status?: string } & ListingFactsSource;

export interface ResidenceCardFacts {
  available: number;
  priceFrom: number | null;
}

/** One residence's card facts from its visible units and their listings. Pure. */
export const residenceCardFacts = (units: CardUnit[], listings: Map<string, CardListing>): ResidenceCardFacts => {
  const rows = units.map((u) => {
    const attached = (u.listingIds ?? [])
      .map((id) => ({ id: String(id), l: listings.get(String(id)) }))
      .filter((x): x is { id: string; l: CardListing } => !!x.l && x.l.status !== 'draft');
    const availability = resolveEffectiveAvailability(
      u.availability as Parameters<typeof resolveEffectiveAvailability>[0],
      attached.map((x) => x.l.status)
    ).availability;
    const primaryId = attached.some((x) => x.id === String(u.primaryListingId)) ? String(u.primaryListingId) : attached[0]?.id;
    const fromListing = listingUnitFacts(primaryId ? listings.get(primaryId) : undefined);
    const own = u.priceVisibility !== 'on_request' && typeof u.price === 'number' && u.price > 0 ? u.price : undefined;
    const price = fromListing.priceWithheld ? undefined : fromListing.price ?? own;
    return { home: !NOT_A_HOME.has(u.unitType ?? ''), available: availability === 'available', price };
  });
  const homes = rows.filter((r) => r.home);
  const free = homes.filter((r) => r.available);
  const prices = (free.length ? free : homes).map((r) => r.price).filter((p): p is number => !!p);
  return { available: rows.filter((r) => r.available).length, priceFrom: prices.length ? Math.min(...prices) : null };
};

/** Card facts for a page of residences: two queries, whatever the page size. */
export const loadResidenceCardFacts = async (developmentIds: unknown[]): Promise<Map<string, ResidenceCardFacts>> => {
  const out = new Map<string, ResidenceCardFacts>();
  if (developmentIds.length === 0) return out;
  const units = (await DevelopmentUnit.find({ developmentId: { $in: developmentIds }, deletedAt: { $exists: false }, visibility: { $ne: 'hidden' } })
    .select('developmentId unitType availability listingIds primaryListingId price priceVisibility')
    .lean()) as unknown as CardUnit[];
  const listingIds = Array.from(new Set(units.flatMap((u) => (u.listingIds ?? []).map(String)))).map((id) => new mongoose.Types.ObjectId(id));
  const rows = listingIds.length
    ? ((await Property.find({ _id: { $in: listingIds } }).select('status listingType price isNegotiable').lean()) as Array<CardListing & { _id: unknown }>)
    : [];
  const listings = new Map(rows.map((r) => [String(r._id), r]));
  const byDevelopment = new Map<string, CardUnit[]>();
  for (const u of units) {
    const key = String(u.developmentId);
    byDevelopment.set(key, [...(byDevelopment.get(key) ?? []), u]);
  }
  for (const id of developmentIds) out.set(String(id), residenceCardFacts(byDevelopment.get(String(id)) ?? [], listings));
  return out;
};

/** A residence's public card with its counts and price as its own page shows them. */
export const withCardFacts = (card: Record<string, unknown>, facts: ResidenceCardFacts | undefined): Record<string, unknown> => {
  if (!facts) return card;
  const stats = { ...((card.stats as Record<string, unknown> | undefined) ?? {}), available: facts.available };
  return { ...card, stats, ...(facts.priceFrom ? { priceFrom: facts.priceFrom } : {}) };
};
