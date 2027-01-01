/** What the refund policy gives back for the plan somebody has now. */
export type NoRefund = 'nothing_paid' | 'too_late' | 'not_first_purchase' | 'refunded_before';
export interface RefundOffer { possible: boolean; reason?: NoRefund; amount: number; currency: string; until?: string; invoice?: string; requestedAt?: string }
