import { useQuery } from '@tanstack/react-query';
import { valuationV2Keys } from '@/src/shared/query/queryKeys';
import { fetchValuationConfig } from '../../data/valuationV2Api';
import type { MarketFlags } from '../../domain/valuationV2Types';

/** Which markets run Valuation V2. While loading, or on error, nothing is enabled (V1 stays). */
export function useValuationConfig() {
  const query = useQuery({
    queryKey: valuationV2Keys.config(),
    queryFn: () => fetchValuationConfig(),
    staleTime: 5 * 60_000,
    retry: false,
  });
  const markets: MarketFlags[] = query.data?.markets ?? [];
  const enabledMarkets = markets.filter((m) => m.valuationV2).map((m) => m.countryCode);
  return {
    isLoading: query.isLoading,
    enabledMarkets,
    v2Available: enabledMarkets.length > 0,
    consentVersion: query.data?.consentVersion ?? '',
    flagsFor: (code: string): MarketFlags | undefined => markets.find((m) => m.countryCode === code),
  };
}
