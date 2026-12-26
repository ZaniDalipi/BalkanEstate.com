import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import type { Agency } from '@/types';
import { agencyKeys } from '@/src/shared/query/queryKeys';
import { navigate } from './navigation';
import { isWholeAgencySlug, paths } from './paths';

/**
 * The address (`country/name`) this agency's page should be at, or null when
 * it is there already or the agency has none to move to.
 */
export function agencyAddressToMoveTo(address: string, agency: Pick<Agency, 'slug'> | undefined): string | null {
  if (!isWholeAgencySlug(agency?.slug)) return null;
  const own = agency.slug.split(/[,/]/).join('/');
  return own === address ? null : own;
}

/**
 * One URL per agency. Links that only know its id (the account page, an email)
 * and old spellings (`serbia,belgrade-homes`) open the page too; once the
 * agency is known the URL is swapped for the one with its name, keeping the
 * query, the hash and what the link passed along. What was loaded moves with
 * it, so nothing is asked for twice, and Back skips the old URL.
 *
 * Returns true while the swap is on its way.
 */
export function useOneAgencyUrl(address: string, agency: Agency | undefined): boolean {
  const queryClient = useQueryClient();
  const { search, hash, state } = useLocation();
  const target = agencyAddressToMoveTo(address, agency);

  useEffect(() => {
    if (!target) return;
    const from = agencyKeys.publicAgency(address);
    const loaded = queryClient.getQueryData(from);
    if (loaded) queryClient.setQueryData(agencyKeys.publicAgency(target), loaded, { updatedAt: queryClient.getQueryState(from)?.dataUpdatedAt });
    navigate(`${paths.agency(target)}${search}${hash}`, { replace: true, state, inPage: true });
  }, [address, target, search, hash, state, queryClient]);

  return target !== null;
}
