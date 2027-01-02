import { toMinor } from './money';

/** The part of a price that a code takes off. `percentage` is 0–100, `fixed` an amount in the price's currency. */
export interface Discount {
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountAmount?: number;
}

export interface Quote {
  listMinor: number;
  discountMinor: number;
  payableMinor: number;
  currency: string;
}

/** What `discount` takes off `priceMinor`: never less than nothing, never more than the price. */
export const discountMinor = (priceMinor: number, discount: Discount): number => {
  const { discountType, discountValue, maxDiscountAmount } = discount;
  if (!Number.isFinite(discountValue) || discountValue <= 0) return 0;
  const raw = discountType === 'percentage'
    ? Math.round((priceMinor * Math.min(discountValue, 100)) / 100)
    : toMinor(discountValue);
  const capped = discountType === 'percentage' && maxDiscountAmount ? Math.min(raw, toMinor(maxDiscountAmount)) : raw;
  return Math.min(capped, priceMinor);
};

/** The price comes from the product, the discount from the stored code. Nothing comes from the browser. */
export const quoteFor = (product: { price: number; currency?: string }, discount?: Discount | null): Quote => {
  const listMinor = toMinor(product.price);
  const off = discount ? discountMinor(listMinor, discount) : 0;
  return { listMinor, discountMinor: off, payableMinor: listMinor - off, currency: (product.currency || 'EUR').toUpperCase() };
};
