/**
 * Launch switches for self-service payments.
 *
 * PAYMENTS_COMING_SOON: while true, the checkout shows the "coming soon" card
 * (coupons, free activation and contact sales) instead of the paid checkout.
 * Set it to false when payments launch.
 *
 * PAYMENTS_DEV_MODE: on a development build or localhost the checkout does not
 * poll the payment status (it would hit the rate limit); it shows a note instead.
 */
export const PAYMENTS_COMING_SOON = true;

export const PAYMENTS_DEV_MODE =
  import.meta.env.DEV || (typeof window !== 'undefined' && window.location.hostname === 'localhost');
