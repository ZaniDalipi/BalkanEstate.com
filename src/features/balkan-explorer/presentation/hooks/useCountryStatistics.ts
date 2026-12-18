import { useMemo } from 'react';
import { useMarketHub } from '@/src/features/market-pages';
import { combineMarketHubs } from '../../domain/explorerStats';
import type { ExplorerStats } from '../../domain/explorerTypes';

/**
 * Live listing counts for every country: the two market overviews (sale and
 * rent), two requests in total however many countries there are, cached and
 * shared with the market landing pages through the same query keys, so a
 * visitor who opens one of them next does not fetch them again.
 */
export function useCountryStatistics(): { stats: ExplorerStats; retry: () => void } {
  const sale = useMarketHub('sale');
  const rent = useMarketHub('rent');

  const stats = useMemo<ExplorerStats>(() => {
    if (sale.data && rent.data) return { status: 'ready', byCode: combineMarketHubs(sale.data, rent.data) };
    if (sale.isError || rent.isError) return { status: 'error' };
    return { status: 'loading' };
  }, [sale.data, rent.data, sale.isError, rent.isError]);

  const retry = () => {
    if (!sale.data) void sale.refetch();
    if (!rent.data) void rent.refetch();
  };
  return { stats, retry };
}
