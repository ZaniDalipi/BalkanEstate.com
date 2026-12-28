import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyListings, propertyKeys } from '@/src/features/properties/api';
import { myPlanKeys } from '@/src/shared/query/queryKeys';
import { keepListings } from '../../data/myPlanApi';
import { listingsToChooseFrom, toggleKept } from '../../domain/keepListings';
import type { Hiding } from '../../domain/plan';

/** Choosing the listings that stay online after a plan ended. */
export function useKeepListings(hiding: Hiding, onSaved: () => void) {
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<string[]>(hiding.keep);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: propertyKeys.myListings(), queryFn: () => getMyListings(), staleTime: 0, retry: 1 });
  const listings = useMemo(() => listingsToChooseFrom(data ?? [], hiding), [data, hiding]);
  const { mutate, isPending: isSaving, isError: saveFailed } = useMutation({
    mutationFn: () => keepListings(chosen),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: myPlanKeys.all });
      onSaved();
    },
  });

  return {
    listings, chosen, isLoading: isPending, loadFailed: isError && !data, retry: () => { void refetch(); },
    toggle: (id: string) => setChosen((now) => toggleKept(now, id, hiding.limit)), isFull: chosen.length >= hiding.limit,
    save: () => mutate(), isSaving, saveFailed,
  };
}
