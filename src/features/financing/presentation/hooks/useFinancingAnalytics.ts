import { useCallback, useEffect, useRef } from 'react';
import { trackEvent } from '@/src/shared/components/marketing';

export type FinancingEvent =
  | 'mortgage_calculator_opened'
  | 'mortgage_calculation_completed'
  | 'mortgage_advanced_opened'
  | 'mortgage_term_compared'
  | 'mortgage_interest_scenario_used'
  | 'mortgage_amortization_viewed'
  | 'mortgage_early_repayment_used'
  | 'mortgage_offer_comparison_used'
  | 'mortgage_summary_shared';

/**
 * Each event at most once per mount, with only the surface and country — never
 * amounts, income or debts. trackEvent itself is a no-op until analytics
 * scripts are loaded, which happens only after consent.
 */
export function useFinancingAnalytics(surface: 'listing' | 'standalone', country: string | null, ready: boolean) {
  const sent = useRef(new Set<FinancingEvent>());
  const track = useCallback((event: FinancingEvent) => {
    if (sent.current.has(event)) return;
    sent.current.add(event);
    trackEvent(event, { surface, country: country ?? 'none' });
  }, [surface, country]);
  useEffect(() => { track('mortgage_calculator_opened'); }, [track]);
  useEffect(() => {
    if (!ready) return undefined;
    const timer = window.setTimeout(() => track('mortgage_calculation_completed'), 2000);
    return () => window.clearTimeout(timer);
  }, [ready, track]);
  return track;
}
