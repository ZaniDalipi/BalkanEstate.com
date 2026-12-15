import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { checkAgencyFavorite, toggleAgencyFavorite } from '@/src/features/saved';
import { agencyKeys } from '../../../data/agencyKeys';

/** Whether the signed-in user saved the agency, and the save/unsave toggle (shown at once, undone if it fails). */
export const useAgencyFavourite = (agencyId: string, isAuthenticated: boolean) => {
  const queryClient = useQueryClient();
  const key = agencyKeys.favourite(agencyId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => checkAgencyFavorite(agencyId),
    enabled: isAuthenticated && !!agencyId,
    retry: false,
  });
  const [isToggling, setIsToggling] = useState(false);

  const toggle = useCallback(async () => {
    if (isToggling) return;
    const favKey = agencyKeys.favourite(agencyId);
    const before = queryClient.getQueryData<boolean>(favKey) ?? false;
    setIsToggling(true);
    queryClient.setQueryData(favKey, !before);
    try {
      const result = await toggleAgencyFavorite(agencyId);
      queryClient.setQueryData(favKey, result.isSaved);
    } catch {
      queryClient.setQueryData(favKey, before);
    } finally {
      setIsToggling(false);
    }
  }, [agencyId, isToggling, queryClient]);

  return { isFavourited: (isAuthenticated && query.data) || false, isToggling, toggle };
};
