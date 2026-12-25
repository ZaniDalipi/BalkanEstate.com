/** What Google Play and the App Store say about a purchase, in one shape. Only these answers decide, never the client. */

export type StoreState = 'active' | 'grace' | 'pending' | 'paused' | 'ended' | 'refunded';

export interface StorePurchase {
  store: 'google' | 'apple';
  /** Stays the same for all renewals: Google's purchase token, Apple's original transaction. */
  key: string;
  /** This one payment. */
  paymentId: string;
  storeProductId: string;
  state: StoreState;
  startsAt: Date;
  expiresAt: Date;
  autoRenewing: boolean;
  price?: number;
  currency?: string;
}

const millis = (value: unknown): Date => new Date(Number(value));
const priceIn = (value: unknown, unit: number): number | undefined =>
  value === undefined || value === null || !Number.isFinite(Number(value)) || Number(value) < 0 ? undefined : Math.round((Number(value) / unit) * 100) / 100;

export interface GoogleAnswer {
  orderId?: string; startTimeMillis?: string; expiryTimeMillis?: string; autoRenewing?: boolean;
  priceAmountMicros?: string; priceCurrencyCode?: string;
  /** 0 pending, 1 received, 2 free trial, 3 pending change; absent when cancelled or expired. */
  paymentState?: number; autoResumeTimeMillis?: string; cancelReason?: number;
}

export const fromGoogle = (answer: GoogleAnswer, key: string, storeProductId: string, now = new Date()): StorePurchase => {
  const expiresAt = millis(answer.expiryTimeMillis);
  const running = expiresAt > now;
  const state: StoreState = answer.autoResumeTimeMillis && !running ? 'paused' : !running ? 'ended' : answer.paymentState === 0 ? 'pending' : 'active';
  return {
    store: 'google', key, paymentId: String(answer.orderId ?? key), storeProductId, state, startsAt: millis(answer.startTimeMillis), expiresAt,
    autoRenewing: answer.autoRenewing === true, price: priceIn(answer.priceAmountMicros, 1_000_000), currency: answer.priceCurrencyCode,
  };
};

export interface AppleTransaction {
  transactionId?: string; originalTransactionId?: string; productId?: string; purchaseDate?: number; expiresDate?: number;
  revocationDate?: number; price?: number; currency?: string;
}

export const fromApple = (transaction: AppleTransaction, autoRenewing = true, now = new Date()): StorePurchase => {
  const expiresAt = millis(transaction.expiresDate);
  return {
    store: 'apple', key: String(transaction.originalTransactionId), paymentId: String(transaction.transactionId), storeProductId: String(transaction.productId),
    state: transaction.revocationDate ? 'refunded' : expiresAt > now ? 'active' : 'ended',
    // Apple gives prices in thousandths.
    startsAt: millis(transaction.purchaseDate), expiresAt, autoRenewing, price: priceIn(transaction.price, 1_000), currency: transaction.currency,
  };
};

export const isComplete = (purchase: StorePurchase): boolean =>
  !!purchase.key && purchase.key !== 'undefined' && purchase.paymentId !== 'undefined'
  && !Number.isNaN(purchase.expiresAt.getTime()) && !Number.isNaN(purchase.startsAt.getTime());
