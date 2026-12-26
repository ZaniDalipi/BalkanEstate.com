/** A plan as `/products?role=…` returns it (what the renewal checkout reads of it). */
export interface ProductData {
  productId: string;
  name: string;
  price: number;
  billingPeriod: 'monthly' | 'yearly' | 'weekly' | 'quarterly' | 'one_time';
}

/** The answer of `/subscriptions/expiry-check`. */
export interface ExpiryCheckResult {
  hasSubscription: boolean;
  isExpired: boolean;
  isExpiringSoon: boolean;
  hoursUntilExpiry: number;
  expirationDate: string;
  productId: string;
  status: string;
}
