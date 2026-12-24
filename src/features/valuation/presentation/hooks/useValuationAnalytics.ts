import { useCallback } from 'react';
import { trackEvent } from '@/src/shared/components/marketing';
import { safeEventProps, type ValuationEvent } from '../../domain/analyticsEvents';

/** Tracks a funnel event with only coarse, non-identifying properties. */
export function useValuationAnalytics() {
  return useCallback((event: ValuationEvent, props: Record<string, unknown> = {}) => {
    try { trackEvent(event, safeEventProps(props)); } catch { /* analytics must never break the flow */ }
  }, []);
}
