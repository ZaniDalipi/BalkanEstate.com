/**
 * Privacy-safe analytics: only coarse, non-identifying fields ever leave the
 * page. No address, name, email, phone or coordinates, whatever is passed in.
 */

export const VALUATION_EVENTS = [
  'valuation_started', 'valuation_location_selected', 'valuation_details_completed', 'valuation_submitted',
  'valuation_completed', 'valuation_insufficient_data', 'valuation_report_downloaded', 'valuation_saved',
  'valuation_recalculated', 'agent_recommendations_viewed', 'agent_profile_opened', 'consultation_started',
  'consultation_requested', 'referral_accepted', 'referral_contacted', 'consultation_completed',
  'referral_listing_created', 'referral_sale_verified', 'referral_revenue_collected',
] as const;
export type ValuationEvent = (typeof VALUATION_EVENTS)[number];

const ALLOWED = ['countryCode', 'propertyType', 'status', 'quality', 'step', 'precision', 'count', 'agentCount', 'surface'] as const;
export type SafeProps = Partial<Record<(typeof ALLOWED)[number], string | number>>;

export function safeEventProps(props: Record<string, unknown>): SafeProps {
  const out: SafeProps = {};
  for (const key of ALLOWED) {
    const v = props[key];
    if (typeof v === 'number' && Number.isFinite(v)) out[key] = Math.round(v);
    else if (typeof v === 'string' && v.length <= 40 && !/@|\d{6,}/.test(v)) out[key] = v;
  }
  return out;
}
