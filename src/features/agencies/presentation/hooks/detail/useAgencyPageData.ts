import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAgencyPage } from '../../../data/agencyApi';
import { agencyKeys } from '../../../data/agencyKeys';
import { membersOf } from '../../../domain/agencyTypes';
import type { AgencyDetail, AgencyMember, AgencyPageData, AgencyProperty } from '../../../domain/agencyTypes';

export type AgencyPatch = (update: (agency: AgencyDetail) => AgencyDetail) => void;

export interface AgencyPageState {
  agency: AgencyDetail;
  members: AgencyMember[];
  properties: AgencyProperty[];
  /** The first load (later refreshes keep showing what is there). */
  loading: boolean;
  /** Change the agency as the page shows it (optimistic updates, server answers). */
  patch: AgencyPatch;
  /** Load the agency again without the loading placeholders. */
  refresh: () => Promise<void>;
}

/**
 * The agency page's data: the agency with its members, and its listings. Until
 * it arrives the page shows the agency it was opened with and no members; if the
 * request fails it keeps that agency and its members, with no listings.
 */
export const useAgencyPageData = (initial: AgencyDetail): AgencyPageState => {
  const queryClient = useQueryClient();
  const id = initial._id;
  const query = useQuery({
    queryKey: agencyKeys.page(id),
    queryFn: ({ signal }) => getAgencyPage(id, signal),
    retry: false,
  });

  const fallback = useMemo<AgencyPageData>(() => ({ agency: initial, properties: [] }), [initial]);
  const data = query.data ?? fallback;
  const settled = !!query.data || query.isError;
  const members = useMemo(() => (settled ? membersOf(data.agency) : []), [settled, data.agency]);

  const patch = useCallback<AgencyPatch>(update => {
    queryClient.setQueryData<AgencyPageData>(agencyKeys.page(id), old => {
      const base = old ?? fallback;
      return { ...base, agency: update(base.agency) };
    });
  }, [queryClient, id, fallback]);

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: agencyKeys.page(id) }), [queryClient, id]);

  return { agency: data.agency, members, properties: data.properties, loading: query.isPending && !query.isError, patch, refresh };
};
