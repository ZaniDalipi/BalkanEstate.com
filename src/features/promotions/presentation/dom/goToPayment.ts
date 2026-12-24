import { validatePaymentRedirectUrl } from '@/src/shared/utils/security';

/** Opens the payment page if its address passes the check; false when it was refused. */
export function goToPayment(url: string): boolean {
  const safe = validatePaymentRedirectUrl(url);
  if (!safe) return false;
  window.location.href = safe;
  return true;
}
