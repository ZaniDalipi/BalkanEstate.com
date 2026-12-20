import { useMemo } from 'react';
import { usePriceTable } from '@/src/features/market-pages';
import { findCityPrice, type CityPrice } from '../../domain/explorerPrices';
import type { ExplorerDeal } from '../../domain/explorerTypes';

export type CityPriceState = { status: 'loading' } | { status: 'ready'; price: CityPrice | null };

/**
 * The median price of a city on the map, from the price table. The table is
 * fetched only once a city is asked about; if it cannot be loaded the dialog
 * simply shows no price (the search still works without it).
 */
export function useCityPrice(countryCode: string | null, city: string | null, deal: ExplorerDeal): CityPriceState {
  const query = usePriceTable({ enabled: !!countryCode && !!city });
  return useMemo<CityPriceState>(() => {
    if (!countryCode || !city) return { status: 'ready', price: null };
    if (query.data) return { status: 'ready', price: findCityPrice(query.data, countryCode, city, deal) };
    return query.isError ? { status: 'ready', price: null } : { status: 'loading' };
  }, [city, countryCode, deal, query.data, query.isError]);
}
