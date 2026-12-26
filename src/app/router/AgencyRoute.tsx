import React, { Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { Agency, Property } from '@/types';
import { QueryErrorBoundary } from '@/src/app/components/QueryErrorBoundary';
import { routeImporters } from '@/src/app/navigation/routePreload';
import { tokenService } from '@/src/shared/api/tokenService';
import { DetailPageSkeleton } from '@/src/shared/components/ui/DetailPageSkeleton';
import { API_CONFIG } from '@/src/shared/constants/app.constants';
import { agencyKeys } from '@/src/shared/query/queryKeys';
import { lazyWithRetry } from './lazyWithRetry';
import { NotFoundPage, RouteLoadError } from './RouteLoadError';
import { useOneAgencyUrl } from './useOneAgencyUrl';
import { useRouteState } from './useRouteState';

const AgencyDetailPage = lazyWithRetry(routeImporters.agencyDetail);

/** Loaded this recently, the page need not load the same again. */
const JUST_NOW_MS = 5_000;

interface LoadedAgency { agency: Agency; properties: Property[] }

/**
 * The agency's slug from the URL — `country/name`, or an id. Old links joined
 * the two with a comma (`serbia,belgrade-homes`).
 */
function normalizeAgencySlug(slug: string): string {
  return slug.replace(',', '/').replace(/\/+$/, '');
}

/** null: the API says there is no such agency. Throws on network/server errors. */
async function fetchAgency(slug: string): Promise<LoadedAgency | null> {
  // The token lets the backend recognise the owner (and add them as a member).
  const token = tokenService.getAccessToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const path = slug.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(`${API_CONFIG.BASE_URL}/agencies/${path}`, { headers, credentials: 'include' });
  if (response.status === 404 || response.status === 400) return null;
  const contentType = response.headers.get('content-type');
  if (!response.ok || !contentType?.includes('application/json')) {
    throw new Error(`Agency request failed (${response.status})`);
  }
  const data = await response.json() as { agency?: Agency; properties?: Property[] };
  return data.agency ? { agency: data.agency, properties: data.properties ?? [] } : null;
}

/**
 * `/agencies/:country/:name` (or `/agencies/:id`): the agency a card passed
 * along at once, or placeholders shaped like the page until it has loaded.
 * Whichever link opened it, the URL ends up as the one with the agency's name.
 */
export const AgencyRoute: React.FC = () => {
  const address = useParams()['*'] ?? '';
  const slug = normalizeAgencySlug(address);
  const passed = useRouteState().agency;
  const { data, isError, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: agencyKeys.publicAgency(slug),
    queryFn: () => fetchAgency(slug),
    enabled: !passed,
    retry: 1,
    refetchOnWindowFocus: false,
    // Never another agency's answer while this one loads: its slug would take the URL.
    placeholderData: undefined,
  });
  const agency = passed ?? data?.agency;
  const isMoving = useOneAgencyUrl(address, agency);

  if (!passed && data === null) return <NotFoundPage />;
  // The page mounts once, at the URL it keeps.
  if (isMoving) return <DetailPageSkeleton />;
  if (!agency) {
    return isError ? <RouteLoadError onRetry={() => void refetch()} retrying={isFetching} /> : <DetailPageSkeleton />;
  }
  return (
    <QueryErrorBoundary>
      <Suspense fallback={<DetailPageSkeleton />}>
        <div className="be-page-fade">
          <AgencyDetailPage
            agency={agency}
            loaded={!passed && data ? { properties: data.properties, isFresh: Date.now() - dataUpdatedAt < JUST_NOW_MS } : undefined}
          />
        </div>
      </Suspense>
    </QueryErrorBoundary>
  );
};
