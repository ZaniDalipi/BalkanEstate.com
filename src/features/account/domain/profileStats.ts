import { csvCell } from '@/src/shared/utils/csv';
/** The statistics tab: the seller's numbers, their sales history, its filters and its CSV. */

export interface UserStats {
  activeListings: number;
  totalListings: number;
  totalViews: number;
  totalSaves: number;
  totalInquiries: number;
  propertiesSold?: number;
  totalSalesValue?: number;
}

export interface SubscriptionInfo {
  productId?: string;
  status?: string;
  expirationDate?: string;
}

export interface SaleRecord {
  _id: string;
  propertyId?: string;
  propertyTitle?: string;
  propertyAddress: string;
  propertyCity: string;
  propertyCountry: string;
  propertyType: string;
  salePrice: number;
  currency: string;
  soldAt: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  totalViews: number;
  totalSaves: number;
  daysOnMarket: number;
  commission?: number;
  imageUrl?: string;
}

export interface SalesHistory {
  sales: SaleRecord[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

/** The counts the user record already carries, shown when the server can't be read. */
export const statsFromUser = (user: { listingsCount?: number; totalListingsCreated?: number }): UserStats => ({
  activeListings: user.listingsCount || 0,
  totalListings: user.totalListingsCreated || 0,
  totalViews: 0,
  totalSaves: 0,
  totalInquiries: 0,
  propertiesSold: 0,
  totalSalesValue: 0,
});

/** The server's numbers, with the user's own listing counts where the server has none. */
export const withListingFallback = (stats: UserStats, user: { listingsCount?: number; totalListingsCreated?: number }): UserStats => ({
  ...stats,
  activeListings: stats.activeListings ?? user.listingsCount ?? 0,
  totalListings: stats.totalListings ?? user.totalListingsCreated ?? 0,
});

const PAID = ['pro', 'enterprise', 'premium'];
const isPaidName = (name: string | undefined) => PAID.some(p => (name || '').toLowerCase().includes(p));

/**
 * Who may download their sales as CSV: a paid plan named on the user, a paid
 * subscription that is active (or trial, or in grace) and not expired, or a
 * user marked as subscribed.
 */
export const canDownloadSales = (
  user: { subscriptionPlan?: string; isSubscribed?: boolean }, sub: SubscriptionInfo | null, now: Date,
): boolean => {
  if (isPaidName(user.subscriptionPlan)) return true;
  if (sub) {
    const active = sub.status === 'active' || sub.status === 'trial' || sub.status === 'grace';
    const notExpired = new Date(sub.expirationDate ?? '') > now;
    if (active && notExpired && isPaidName(sub.productId)) return true;
  }
  return !!user.isSubscribed;
};

export type SaleTypeFilter = 'all' | 'apartment' | 'house' | 'villa' | 'land' | 'commercial';
export type SaleDateFilter = 'all' | 'thisMonth' | 'last3Months' | 'last6Months' | 'thisYear' | 'lastYear';
export type SalePriceFilter = 'all' | 'under100k' | '100k-500k' | '500k-1m' | 'over1m';

export interface SaleFilters {
  type: SaleTypeFilter;
  date: SaleDateFilter;
  price: SalePriceFilter;
}

export const NO_SALE_FILTERS: SaleFilters = { type: 'all', date: 'all', price: 'all' };

export const hasSaleFilters = (f: SaleFilters): boolean => f.type !== 'all' || f.date !== 'all' || f.price !== 'all';

const inDateRange = (soldAt: Date, filter: SaleDateFilter, now: Date): boolean => {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (filter) {
    case 'thisMonth': return soldAt >= new Date(y, m, 1);
    case 'last3Months': return soldAt >= new Date(y, m - 3, 1);
    case 'last6Months': return soldAt >= new Date(y, m - 6, 1);
    case 'thisYear': return soldAt >= new Date(y, 0, 1);
    // Up to the start of 31 December, as before.
    case 'lastYear': return soldAt >= new Date(y - 1, 0, 1) && soldAt <= new Date(y - 1, 11, 31);
    default: return true;
  }
};

const inPriceRange = (price: number, filter: SalePriceFilter): boolean => {
  switch (filter) {
    case 'under100k': return price < 100_000;
    case '100k-500k': return price >= 100_000 && price < 500_000;
    case '500k-1m': return price >= 500_000 && price < 1_000_000;
    case 'over1m': return price >= 1_000_000;
    default: return true;
  }
};

export const filterSales = (sales: SaleRecord[], f: SaleFilters, now: Date): SaleRecord[] => sales.filter(sale =>
  (f.type === 'all' || sale.propertyType.toLowerCase() === f.type)
  && inDateRange(new Date(sale.soldAt), f.date, now)
  && inPriceRange(sale.salePrice, f.price));

export interface SalesSummary {
  totalSales: number;
  totalRevenue: number;
  averageSalePrice: number;
  averageDaysOnMarket: number;
}

export const summarizeSales = (sales: SaleRecord[]): SalesSummary => {
  if (sales.length === 0) return { totalSales: 0, totalRevenue: 0, averageSalePrice: 0, averageDaysOnMarket: 0 };
  const totalRevenue = sales.reduce((sum, s) => sum + s.salePrice, 0);
  const totalDays = sales.reduce((sum, s) => sum + s.daysOnMarket, 0);
  return {
    totalSales: sales.length,
    totalRevenue,
    averageSalePrice: totalRevenue / sales.length,
    averageDaysOnMarket: totalDays / sales.length,
  };
};

const CSV_HEADERS = ['Title', 'Address', 'City', 'Country', 'Type', 'Beds', 'Baths', 'Sqft', 'Sale Price', 'Days on Market', 'Sold Date'];

/** The sales as CSV (cells escaped and guarded against spreadsheet formulas); dates in the browser's short format. */
export const salesCsv = (sales: SaleRecord[]): string => [
  CSV_HEADERS.join(','),
  ...sales.map(s => [
    s.propertyTitle || '', s.propertyAddress, s.propertyCity, s.propertyCountry, s.propertyType,
    s.beds || '', s.baths || '', s.sqft || '', s.salePrice, s.daysOnMarket, new Date(s.soldAt).toLocaleDateString(),
  ].map(csvCell).join(',')),
].join('\n');

/** "sales_history_2026-03-10.csv". */
export const salesCsvName = (now: Date): string => `sales_history_${now.toISOString().split('T')[0]}.csv`;

/** €1.5M, €250K, €900. */
export const formatEuroShort = (amount: number): string => {
  if (amount >= 1_000_000) return `€${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1000) return `€${(amount / 1000).toFixed(0)}K`;
  return `€${amount}`;
};

/** 1.5M, 15K, 999. */
export const formatCountShort = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
  return n.toLocaleString();
};
