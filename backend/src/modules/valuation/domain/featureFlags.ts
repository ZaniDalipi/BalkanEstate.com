/**
 * Feature flags for V2, per market. Defaults are conservative: V2 valuation
 * and agent matching follow env switches, and anything that moves money is off
 * unless a market is explicitly approved for its jurisdiction and entity.
 */

import { COUNTRY_CODES, type CountryCode } from './places';

export interface MarketFlags {
  valuationV2: boolean;
  agentMatching: boolean;
  sellerReferrals: boolean;
  /** Real charges. Requires legal approval for this market AND the global switch. */
  referralBilling: boolean;
}

export interface MarketConfigInput {
  countryCode: string;
  valuationV2Enabled?: boolean;
  agentMatchingEnabled?: boolean;
  sellerReferralsEnabled?: boolean;
  referralBillingApproved?: boolean;
  legalApprovalRef?: string;
  operatingEntity?: string;
}

const bool = (v: string | undefined, fallback: boolean): boolean =>
  v === undefined ? fallback : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());

const list = (v: string | undefined): Set<string> | null =>
  v ? new Set(v.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)) : null;

export function resolveMarketFlags(
  env: Record<string, string | undefined>,
  stored: MarketConfigInput | undefined,
  country: CountryCode,
): MarketFlags {
  const markets = list(env.VALUATION_V2_MARKETS);
  const inMarket = markets === null || markets.has(country);
  const valuationV2 = bool(env.VALUATION_V2_ENABLED, false) && inMarket && (stored?.valuationV2Enabled ?? true);
  const agentMatching = valuationV2 && bool(env.AGENT_MATCHING_ENABLED, false) && (stored?.agentMatchingEnabled ?? true);
  const sellerReferrals = agentMatching && bool(env.SELLER_REFERRALS_ENABLED, false) && (stored?.sellerReferralsEnabled ?? false);
  const referralBilling = sellerReferrals
    && bool(env.REFERRAL_BILLING_ENABLED, false)
    && stored?.referralBillingApproved === true
    && !!stored.legalApprovalRef && !!stored.operatingEntity;
  return { valuationV2, agentMatching, sellerReferrals, referralBilling };
}

export const ALL_MARKETS: readonly CountryCode[] = COUNTRY_CODES;
