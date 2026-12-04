import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { getAgencies, getAgency } from '../../../data/agencyApi';
import { agencyKeys } from '../../../data/agencyKeys';
import { DIRECTORY_LIMIT, sortAgencies, type DirectoryFilter, type DirectorySort } from '../../../domain/agencyDirectory';
import { httpStatus } from '../../httpError';

interface Options {
  filter: DirectoryFilter;
  search: string;
  sortBy: DirectorySort;
  /** The signed-in agent's agency, for the "my agency" filter. */
  myAgencyId?: string | null;
}

/**
 * The agencies the directory lists: up to 50 (featured only, or matching the
 * search), or just the agent's own agency, in the chosen order.
 */
export const useAgencyDirectory = ({ filter, search, sortBy, myAgencyId }: Options) => {
  const { t } = useTranslation(['agents']);
  const mine = filter === 'myAgency' && !!myAgencyId;
  const filters = { featured: filter === 'featured' ? true : undefined, search: search || undefined, limit: DIRECTORY_LIMIT };

  const list = useQuery({
    queryKey: agencyKeys.list(filters),
    queryFn: ({ signal }) => getAgencies(filters, signal),
    enabled: !mine,
    placeholderData: undefined,
    retry: false,
  });
  const own = useQuery({
    queryKey: agencyKeys.detail(myAgencyId || ''),
    queryFn: () => getAgency(myAgencyId || ''),
    enabled: mine,
    placeholderData: undefined,
    retry: false,
  });

  const active = mine ? own : list;
  const ownAgency = own.data;
  const listed = list.data?.agencies;
  const agencies = useMemo(
    () => sortAgencies(mine ? (ownAgency ? [ownAgency] : []) : listed ?? [], sortBy),
    [mine, ownAgency, listed, sortBy],
  );

  let error: string | null = null;
  if (active.isError) {
    const status = httpStatus(active.error);
    error = mine && status !== undefined ? `Failed to load agency (${status})` : t('agencies.unableToLoad');
  }

  return { agencies, loading: active.isPending, error, refetch: () => void active.refetch() };
};
