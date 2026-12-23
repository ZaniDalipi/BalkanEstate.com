/**
 * `GET /promotions` → the cards, the promotion of each listing, and the counts.
 * The endpoint already populates each listing, so no listing request is needed.
 */
import type { Property } from '@/src/shared/types';
import { copyTypeAttributes } from '@/src/shared/property/typeAttributes';
import type {
  BackendPromotedProperty, BackendPromotion, BackendPromotionSeller, PromotionFilter, PromotionsOverview,
} from './promotionTypes';

const idOf = (value: { id?: string; _id?: string } | string | null | undefined): string => {
  if (!value) return '';
  return typeof value === 'string' ? value : value.id || value._id || '';
};

const time = (value: unknown, fallback: number): number => (value ? new Date(String(value)).getTime() : fallback);

/** The listing of one promotion, as a card shows it. */
export function promotionToProperty(promo: BackendPromotion, now: number = Date.now()): Property {
  const prop: BackendPromotedProperty = typeof promo.propertyId === 'object' && promo.propertyId ? promo.propertyId : {};
  const propId = idOf(promo.propertyId);
  const seller: BackendPromotionSeller = typeof prop.sellerId === 'object' && prop.sellerId ? prop.sellerId : {};
  const p = prop as Record<string, unknown> & { images?: { url?: string }[] };

  return {
    id: propId,
    sellerId: typeof prop.sellerId === 'object' ? idOf(seller) : prop.sellerId || '',
    status: p.status || 'active',
    title: p.title || '',
    price: p.price || 0,
    address: p.address || '',
    city: p.city || '',
    country: p.country || '',
    propertyType: p.propertyType || 'apartment',
    imageUrl: p.imageUrl || p.images?.[0]?.url || '',
    images: p.images || [],
    lat: p.lat || 0,
    lng: p.lng || 0,
    // Whatever this listing's type carries, from the one table that decides
    // it — naming beds and baths by hand left a shop's offices behind.
    ...copyTypeAttributes(prop),
    sqft: p.sqft,
    seller: {
      type: seller.role === 'agent' ? 'agent' : 'private',
      name: seller.name || '',
      phone: seller.phone || '',
      avatarUrl: seller.avatarUrl,
      avatarOptions: seller.avatarOptions,
      gender: seller.gender,
      agencyName: seller.agencyName,
    },
    createdAt: time(p.createdAt, now),
    lastRenewed: time(p.lastRenewed, now),
    views: p.views || 0,
    saves: p.saves || 0,
    inquiries: p.inquiries || 0,
    isPromoted: promo.isActive !== false,
    promotionTier: promo.promotionTier,
    promotionStartDate: promo.startDate ? new Date(promo.startDate).getTime() : undefined,
    promotionEndDate: promo.endDate ? new Date(promo.endDate).getTime() : undefined,
    hasUrgentBadge: promo.hasUrgentBadge || false,
  } as Property;
}

/** Whether a promoted listing is still running at `now`. */
export const isRunning = (p: Property, now: number): boolean =>
  !!p.isPromoted && !!p.promotionEndDate && p.promotionEndDate > now;

/** The cards, the promotion by listing id, and the active/ended/per-tier counts. */
export function toPromotionsOverview(promotions: BackendPromotion[] | undefined, now: number = Date.now()): PromotionsOverview {
  const byListing: Record<string, BackendPromotion> = {};
  const promoted: Property[] = [];

  (promotions || []).forEach((promo) => {
    const listingId = idOf(promo.propertyId);
    if (!listingId) return;
    byListing[listingId] = promo;
    promoted.push(promotionToProperty(promo, now));
  });

  const active = promoted.filter((p) => isRunning(p, now));
  const tierCounts: Record<string, number> = {};
  active.forEach((p) => {
    const tier = p.promotionTier || 'standard';
    tierCounts[tier] = (tierCounts[tier] || 0) + 1;
  });

  return {
    promotedProperties: promoted,
    promotions: byListing,
    stats: { active: active.length, expired: promoted.length - active.length, total: promoted.length, tierCounts },
  };
}

/** The cards a tab shows. Unlike the counts, the tabs look at the end date only. */
export function filterPromoted(properties: Property[], filter: PromotionFilter, now: number): Property[] {
  return properties.filter((p) => {
    if (filter === 'active') return !!p.promotionEndDate && p.promotionEndDate > now;
    if (filter === 'expired') return !p.promotionEndDate || p.promotionEndDate <= now;
    return true;
  });
}
