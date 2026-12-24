/** The plan numbers a feature line may name: `{listingsLimit}`, `{promotionCoupons}`, `{teamMembersLimit}`. */
export interface FeaturePlaceholders {
  listingsLimit?: number | string | null;
  promotionCoupons?: number | string | null;
  teamMembersLimit?: number | string | null;
}

const PLACEHOLDERS = ['listingsLimit', 'promotionCoupons', 'teamMembersLimit'] as const;

/**
 * A plan's feature line as shown: the product's numbers put in for its
 * placeholders (each one once, and only when the product has a number for it).
 * A feature stored as an object shows its `name`.
 */
export function featureText(feature: unknown, product?: FeaturePlaceholders | null): string {
  if (typeof feature !== 'string') {
    // Kept as it was: an object without a name is passed through as it is.
    return typeof feature === 'object' ? (feature as { name?: string }).name || (feature as unknown as string) : String(feature);
  }
  if (!product) return feature;
  let result = feature;
  for (const key of PLACEHOLDERS) {
    const value = product[key];
    if (result.includes(`{${key}}`) && value) result = result.replace(`{${key}}`, String(value));
  }
  return result;
}
