import type { MyPlan } from './plan';

/** What a Pro product gives, with the numbers staff set for it. */
export interface ProProduct { productId: string; listingsLimit?: number; privateListings?: number; agencyListings?: number }
export interface ProOffer { period: 'month' | 'year'; listings: number; per: 'month' | 'year'; forAgency: number }

const PRO_IDS = { month: ['pro_monthly', 'seller_pro_monthly'], year: ['pro_yearly', 'seller_pro_yearly'] } as const;

const offerFrom = (products: readonly ProProduct[], period: 'month' | 'year', inAgency: boolean): ProOffer[] => {
  const ids: readonly string[] = PRO_IDS[period];
  const product = products.find(({ productId }) => ids.includes(productId));
  const listings = inAgency ? product?.privateListings : product?.listingsLimit;
  if (!product || !listings) return [];
  // A yearly plan brings its own year to the agency
  const brings = (period === 'year' ? product.listingsLimit : product.agencyListings) ?? 0;
  return [{ period, listings, per: inAgency ? 'month' : period, forAgency: inAgency ? brings : 0 }];
};

/** What Pro monthly and yearly would add for this person. Empty while the products are not known. */
export const proOffers = (products: readonly ProProduct[], plan: MyPlan): ProOffer[] => {
  const inAgency = plan.membership !== null && plan.membership.standing !== 'owner';
  return [...offerFrom(products, 'month', inAgency), ...offerFrom(products, 'year', inAgency)];
};

/** Offered to people who have no plan now. */
export const needsPro = ({ listings, membership }: MyPlan): boolean => listings.own.per === 'online' && membership?.standing !== 'owner';
