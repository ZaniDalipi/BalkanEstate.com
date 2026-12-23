/** Query keys of the promotions feature. The list and history keys keep their earlier shapes. */
export const promotionKeys = {
  all: ['promotions'] as const,
  lists: () => [...promotionKeys.all, 'list'] as const,
  history: (propertyId: string) => [...promotionKeys.all, 'history', propertyId] as const,
  tiers: () => [...promotionKeys.all, 'tiers'] as const,
  allocation: () => [...promotionKeys.all, 'agency-allocation'] as const,
};
