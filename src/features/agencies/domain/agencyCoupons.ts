import type { PromotionCoupons } from './agencyTypes';

/**
 * Promotion coupon counts (and codes) from the server, laid over what the page
 * holds: a missing field keeps the current value.
 */
export const mergePromotionCoupons = (
  current: PromotionCoupons | undefined,
  update: Partial<PromotionCoupons>,
): PromotionCoupons => ({
  ...current,
  monthly: update.monthly ?? current?.monthly ?? 0,
  available: update.available ?? current?.available ?? 0,
  used: update.used ?? current?.used ?? 0,
  codes: update.codes ?? current?.codes,
});

/**
 * A code an agent types to join: an agency registration coupon is 3 + 8
 * characters (`DRH-1A2B3C4D`), an invitation code starts with `AGY-`.
 */
export const normalizeJoinCode = (code: string): string => code.trim().toUpperCase();

export const isAgentCouponCode = (code: string): boolean =>
  !code.startsWith('AGY-') && /^[A-Z0-9]{3}-[A-Z0-9]{8}$/.test(code);

/** The message for a coupon the server refused, by its error code (null: show the server's message). */
export const redeemErrorMessage = (code: string | null | undefined): { key: string; defaultValue: string } | null => {
  switch (code) {
    case 'INVALID_COUPON':
    case 'INVALID_COUPON_FORMAT':
      return { key: 'agencies:ui.agencyDetailPage.invalidCouponCodePleaseCheck', defaultValue: 'Invalid coupon code. Please check and try again.' };
    case 'COUPON_ALREADY_USED':
      return { key: 'agencies:ui.agencyDetailPage.thisCouponHasAlreadyBeen', defaultValue: 'This coupon has already been used.' };
    case 'COUPON_EXPIRED':
      return { key: 'agencies:ui.agencyDetailPage.thisCouponHasExpired', defaultValue: 'This coupon has expired.' };
    case 'AGENCY_SUBSCRIPTION_INACTIVE':
      return { key: 'agencies:ui.agencyDetailPage.theAgencySubscriptionIsNo', defaultValue: 'The agency subscription is no longer active.' };
    default:
      return null;
  }
};

/** What `POST /agencies/coupons/redeem` sends back. */
export interface RedeemCouponResult<Tier extends string = string, Status extends string = string> {
  subscription?: { tier: Tier; status: Status; listingsLimit: number; expiresAt?: string };
  agency?: { id: string; name?: string; role?: string };
}

interface ViewerSubscription {
  activeListingsCount?: number;
  privateSellerCount?: number;
  agentCount?: number;
}

/**
 * The signed-in user after redeeming: the Pro plan the coupon granted (the
 * usage counters kept) and their new agency. Null when the answer lacks either.
 */
export const userAfterCouponRedeem = <S extends ViewerSubscription, Tier extends string, Status extends string>(
  current: S | undefined,
  result: RedeemCouponResult<Tier, Status>,
  joinedAt: string,
) => {
  if (!result.subscription || !result.agency?.id) return null;
  return {
    subscription: {
      ...current,
      tier: result.subscription.tier,
      status: result.subscription.status,
      listingsLimit: result.subscription.listingsLimit,
      activeListingsCount: current?.activeListingsCount ?? 0,
      privateSellerCount: current?.privateSellerCount ?? 0,
      agentCount: current?.agentCount ?? 0,
      expiresAt: result.subscription.expiresAt,
    },
    agencyId: result.agency.id,
    agencyName: result.agency.name ?? '',
    agency: { agencyId: result.agency.id, role: result.agency.role ?? 'agent', joinedAt },
  };
};
