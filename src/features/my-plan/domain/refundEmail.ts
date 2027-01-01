import type { RefundOffer } from './refundOffer';

/** The email the refund policy asks for, ready to send from the customer's own mail program. */
export const refundEmailLink = (to: string, { invoice, amount, currency }: RefundOffer, reason: string): string => {
  const subject = ['Refund Request', invoice].filter(Boolean).join(' ');
  const body = [invoice && `Invoice: ${invoice}`, `Amount: ${amount.toFixed(2)} ${currency}`, 'Account email: ', `Reason: ${reason.trim()}`].filter(Boolean).join('\n');
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
