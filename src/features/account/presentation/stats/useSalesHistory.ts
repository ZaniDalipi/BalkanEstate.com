import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMySales } from '../../data/profileStatsApi';
import { accountKeys } from '../../data/accountKeys';
import { filterSales, NO_SALE_FILTERS, summarizeSales, type SaleFilters } from '../../domain/profileStats';

/** The sales history, asked for when first opened, with its filters and the summary of what they show. */
export function useSalesHistory(userId: string) {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<SaleFilters>(NO_SALE_FILTERS);
  const history = useQuery({
    queryKey: accountKeys.sales(userId),
    queryFn: getMySales,
    enabled: open,
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const shown = open && !!history.data;
  const sales = history.data?.sales;
  const filtered = useMemo(() => (sales ? filterSales(sales, filters, new Date()) : []), [sales, filters]);
  const summary = useMemo(() => summarizeSales(filtered), [filtered]);

  // Opened again after a failure, it asks again.
  const toggle = () => {
    if (shown) setOpen(false);
    else if (open && history.isError) void history.refetch();
    else setOpen(true);
  };

  return {
    history: shown ? history.data : undefined,
    loading: open && history.isFetching && !history.data,
    shown, toggle, filters, setFilters, filtered, summary,
  };
}

export type SalesHistoryState = ReturnType<typeof useSalesHistory>;
