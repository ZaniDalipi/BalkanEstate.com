import { useEffect, useMemo, useState } from 'react';
import { useCityMarketData } from '@/src/features/cities';
import {
  benchmarkDifference,
  getMarketReference,
  initialReferenceCode,
  officialBenchmark,
  type MarketSource,
} from '../../domain/marketReference';

interface MarketReferenceOptions {
  initialCountryCode?: string;
  countryName?: string;
  city?: string;
  comparePricePerSqm?: number;
}

/** The chosen source and country, and the benchmark figures they lead to. */
export function useMarketReference({ initialCountryCode, countryName, city, comparePricePerSqm }: MarketReferenceOptions) {
  const resolvedInitial = useMemo(
    () => initialReferenceCode(initialCountryCode, countryName),
    [initialCountryCode, countryName],
  );
  const [source, setSource] = useState<MarketSource>('official');
  const [countryCode, setCountryCode] = useState(resolvedInitial);

  useEffect(() => setCountryCode(resolvedInitial), [resolvedInitial]);

  const reference = getMarketReference(countryCode);
  const lookupCity = city && countryCode === resolvedInitial ? city : reference.capital.city;

  // Our marketplace / official backend figures for the representative city.
  const { data: marketData, isLoading } = useCityMarketData(lookupCity, reference.name);

  const official = officialBenchmark(reference, marketData);
  const listingsValue = marketData?.listingAvgPricePerSqm ?? 0;
  const activeValue = source === 'official' ? official.value : listingsValue;

  return {
    source, setSource, countryCode, setCountryCode, lookupCity, isLoading,
    official, hasListings: listingsValue > 0, activeValue,
    difference: benchmarkDifference(comparePricePerSqm, activeValue),
  };
}
