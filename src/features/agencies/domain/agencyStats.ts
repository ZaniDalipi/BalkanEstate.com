import type { AgencyDetail, AgencyMember, AgencyProperty } from './agencyTypes';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** Members ordered by performance: sales value, then sold count and rating, weighted. */
export const rankMembers = (members: readonly AgencyMember[]): AgencyMember[] => {
  const score = (m: AgencyMember) =>
    (m.stats?.totalSalesValue || 0) + (m.stats?.propertiesSold || 0) * 10000 + (m.stats?.rating || 0) * 5000;
  return [...members].sort((a, b) => score(b) - score(a));
};

export type RankIcon = 'trophy' | 'medal2' | 'medal3';

export interface RankBadge {
  icon: RankIcon | null;
  /** Tailwind gradient stops for the badge and the card's top bar. */
  color: string;
  text: string;
}

/** The badge on a member's card by their place in the ranking (0-based). */
export const rankBadge = (index: number): RankBadge => {
  if (index === 0) return { icon: 'trophy', color: 'from-amber-400 to-amber-600', text: '#1' };
  if (index === 1) return { icon: 'medal2', color: 'from-slate-300 to-slate-500', text: '#2' };
  if (index === 2) return { icon: 'medal3', color: 'from-orange-400 to-orange-600', text: '#3' };
  return { icon: null, color: 'from-primary to-blue-600', text: `#${index + 1}` };
};

export interface PropertiesByStatus {
  active: AgencyProperty[];
  sold: AgencyProperty[];
  rented: AgencyProperty[];
}

export const splitByStatus = (properties: readonly AgencyProperty[]): PropertiesByStatus => ({
  active: properties.filter(p => p.status === 'active'),
  sold: properties.filter(p => p.status === 'sold'),
  rented: properties.filter(p => p.status === 'rented'),
});

export const withCoordinates = (properties: readonly AgencyProperty[]): AgencyProperty[] =>
  properties.filter(p => p.lat && p.lng);

export interface SalesStats {
  salesLast12Months: number;
  totalSales: number;
  minPrice: number;
  maxPrice: number;
  averagePrice: number;
}

/** The backend's sales stats where it sends them, otherwise worked out from the sold listings. */
export const salesStats = (
  stored: AgencyDetail['salesStats'],
  sold: readonly AgencyProperty[],
  now: number,
): SalesStats => {
  const prices = sold.map(p => p.price).filter(Boolean);
  return {
    salesLast12Months: stored?.salesLast12Months ?? sold.filter(p => !!p.soldAt && p.soldAt >= now - YEAR_MS).length,
    totalSales: stored?.totalSales ?? sold.length,
    minPrice: stored?.minPrice ?? (prices.length > 0 ? Math.min(...prices) : 0),
    maxPrice: stored?.maxPrice ?? (prices.length > 0 ? Math.max(...prices) : 0),
    averagePrice: stored?.averagePrice ?? (prices.length > 0 ? prices.reduce((sum, price) => sum + price, 0) / prices.length : 0),
  };
};

export type ListingTypeFilter = 'all' | 'sale' | 'rent';

/** A listing without a type counts as for sale. */
const listingTypeOf = (p: AgencyProperty) => p.listingType || 'sale';

export const filterByListingType = (properties: readonly AgencyProperty[], filter: ListingTypeFilter): AgencyProperty[] =>
  filter === 'all' ? [...properties] : properties.filter(p => listingTypeOf(p) === filter);

export const countListingTypes = (properties: readonly AgencyProperty[]) => ({
  sale: properties.filter(p => listingTypeOf(p) === 'sale').length,
  rent: properties.filter(p => p.listingType === 'rent').length,
});

/** The description split into paragraphs (blank lines or single line breaks). */
export const descriptionParagraphs = (description: string): string[] =>
  description.split(/\n\s*\n|\n/).map(p => p.trim()).filter(p => p.length > 0);

/** Whether the agency has a usable map position (not missing, not NaN, not 0,0). */
export const hasMapPosition = (lat?: number, lng?: number): lat is number =>
  lat != null && lng != null && !isNaN(lat) && !isNaN(lng) && !(lat === 0 && lng === 0);
