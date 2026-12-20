import type { PricingTab, PricingUser } from './pricingTypes';

/** A plan limit for display (-1 = unlimited). */
export const formatLimit = (value?: number): string => {
  if (value === undefined || value === null) return '0';
  if (value === -1) return 'Unlimited';
  return value.toString();
};

/** The background class of a product badge colour. */
export function badgeColor(color?: string): string {
  switch (color) {
    case 'red': return 'bg-red-500';
    case 'green': return 'bg-green-500';
    case 'amber': return 'bg-amber-500';
    default: return 'bg-primary';
  }
}

export function billingLabel(billingPeriod?: string): string {
  switch (billingPeriod) {
    case 'yearly': return '/year';
    case 'monthly': return '/month';
    case 'weekly': return '/week';
    default: return '';
  }
}

/** The role the checkout is told about. */
export const checkoutRole = (user: Pick<PricingUser, 'role'> | null): 'buyer' | 'private_seller' | 'agent' =>
  user?.role === 'agent' ? 'agent' : 'private_seller';

const TABS: PricingTab[] = ['seller', 'buyer', 'listing', 'agency'];

/** The tab named by `?tab=`, else the seller tab. */
export function tabFromSearch(search: string): PricingTab {
  const tab = new URLSearchParams(search).get('tab');
  return TABS.includes(tab as PricingTab) ? (tab as PricingTab) : 'seller';
}

/** The special offer named by `?offer=`. */
export const offerFromSearch = (search: string): string | null => new URLSearchParams(search).get('offer') || null;
