import type { Product, PromotionPlan } from './pricingTypes';

/**
 * Narrow the full product list to the ones a tab should show, mirroring the
 * server's own role filter (GET /products?role=… matches targetRole or 'all').
 */
export function productsForRole(products: Product[], role: string): Product[] {
  return products.filter((p) => p.targetRole === role || p.targetRole === 'all');
}

/** The plan cards a tab shows, picked from its products (Enterprise from the full catalogue). */
export function planProducts(products: Product[], allProducts: Product[]) {
  // Taken from the full catalogue rather than the tab's slice: the plan is targeted at
  // sellers but the agency tab offers it too.
  const enterpriseProduct = allProducts.find((p) => p.productId.includes('enterprise'));
  const proYearlyProduct = products.find((p) => p.productId.includes('pro_yearly') || p.productId.includes('yearly') && !p.productId.includes('enterprise'));
  const proMonthlyProduct = products.find((p) => p.productId.includes('pro_monthly') || p.productId.includes('monthly'));
  const buyerProduct = products.find((p) => p.productId.includes('buyer'));
  const sellerProducts = [proYearlyProduct, proMonthlyProduct].filter(Boolean) as Product[];
  return { enterpriseProduct, proYearlyProduct, proMonthlyProduct, buyerProduct, sellerProducts };
}

/** Regular listing and agency plans, and the special offers. */
export function splitPromotionPlans(plans: PromotionPlan[]) {
  return {
    listingPromotionPlans: plans.filter((p) => p.category === 'listing' && !p.isSpecialOffer),
    agencyFeaturePlans: plans.filter((p) => p.category === 'agency' && !p.isSpecialOffer),
    specialOffers: plans.filter((p) => p.isSpecialOffer),
  };
}
