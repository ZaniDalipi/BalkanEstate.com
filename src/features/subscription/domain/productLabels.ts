/** The product id as words ("pro_monthly" → "pro monthly"). */
export const productLabel = (productId: string): string => productId.replace(/_/g, ' ');

/** True for a yearly (or annual) product id. */
export const isYearlyOrAnnual = (productId: string): boolean => productId.includes('yearly') || productId.includes('annual');
