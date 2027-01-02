/**
 * What of an agency's record only its own people may see: its plan, its coupon
 * pool, who joined when and with which code. Everything else is on the public page.
 */
const MEMBERS_ONLY = ['invitationCode', 'subscription', 'promotionCoupons', 'agentDetails', 'agentCoupons', 'trial', 'gracePeriod', '__v'] as const;

export const withoutMemberFields = <T extends Record<string, unknown>>(agency: T): Omit<T, (typeof MEMBERS_ONLY)[number]> => {
  const copy: Record<string, unknown> = { ...agency };
  for (const field of MEMBERS_ONLY) delete copy[field];
  return copy as Omit<T, (typeof MEMBERS_ONLY)[number]>;
};
