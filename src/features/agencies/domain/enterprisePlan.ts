/** The Enterprise plan creating an agency is sold with. */
export interface EnterprisePlan {
  name: string;
  price: number;
  interval: 'month' | 'year';
  productId: string;
}

/** Shown until (or when) the plan cannot be read from the products. */
export const DEFAULT_ENTERPRISE_PLAN: EnterprisePlan = {
  name: 'Enterprise',
  price: 999,
  interval: 'year',
  productId: 'enterprise_yearly',
};

interface ProductLike {
  productId?: string;
  name?: string;
  price?: number;
  billingPeriod?: string;
}

/** The Enterprise product among the seller products (by id or name). */
export const findEnterpriseProduct = <P extends ProductLike>(products: readonly P[] | undefined): P | undefined =>
  products?.find(p => p.productId?.toLowerCase().includes('enterprise') || p.name?.toLowerCase().includes('enterprise'));

/** The Enterprise plan among the seller products, or `fallback` (whose product id fills a missing one). */
export const enterprisePlanFrom = (
  products: readonly ProductLike[] | undefined,
  fallback: EnterprisePlan = DEFAULT_ENTERPRISE_PLAN,
): EnterprisePlan => {
  const enterprise = findEnterpriseProduct(products);
  if (!enterprise) return fallback;
  return {
    name: enterprise.name || 'Enterprise',
    price: enterprise.price || 999,
    interval: enterprise.billingPeriod === 'monthly' ? 'month' : 'year',
    productId: enterprise.productId || fallback.productId,
  };
};
