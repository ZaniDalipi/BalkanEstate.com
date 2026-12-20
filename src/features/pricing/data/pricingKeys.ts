/** Query keys of the pricing page (same shapes as before the move; admin invalidates ['products']). */
export const pricingKeys = {
  products: () => ['products'] as const,
  promotionPlans: () => ['promotionPlans'] as const,
  userListings: () => ['userListings'] as const,
};
