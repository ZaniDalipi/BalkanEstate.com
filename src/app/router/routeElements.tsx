/**
 * Route elements that do more than render a page: resolve the language, load
 * the record a detail URL names, guard a page, or redirect an old URL.
 *
 * Each reads what it needs from the URL (`useParams`) and optionally from the
 * navigation state a link passed along (`useLocation().state`) — the listing a
 * card already had, say — but never depends on it: a reload or a shared link
 * carries no state and must land on the same page.
 */

import React, { lazy, useEffect, useLayoutEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { useAppContext } from '@/context/AppContext';
import { UserRole, type Agency, type Property } from '@/types';
import { isLanguageSupported, type LanguageCode } from '@/src/i18n';
import { activateLanguage, detectPreferredLanguage } from '@/src/utils/languageRouting';
import { QueryErrorBoundary } from '@/src/app/components/QueryErrorBoundary';
import { RouteLoader } from '@/src/shared/components/ui/RouteLoader';
import { tokenService } from '@/src/shared/api/tokenService';
import { API_CONFIG } from '@/src/shared/constants/app.constants';
import { getProperty, propertyKeys } from '@/src/features/properties/api';
import { routeImporters } from '@/src/app/navigation/routePreload';
import { lazyWithRetry } from './lazyWithRetry';
import { localizePath } from './navigation';
import { paths } from './paths';
import { useOpenSidebar } from './layoutContext';
import { readLastPage } from './lastPage';
import { RememberLastPage } from './RememberLastPage';
import { signedInLandingPage } from '@/src/shared/auth/authReturn';

const PropertyDetailsPage = lazyWithRetry(routeImporters.propertyDetails);
const AgencyDetailPage = lazyWithRetry(routeImporters.agencyDetail);
const SellerDashboard = lazy(() => import('@/src/features/seller/components/SellerDashboard'));
const SearchPage = lazy(() => import('@/src/features/search/components').then(m => ({ default: m.SearchPage })));
const NotFoundPage = lazy(() => import('@/src/components/ui/not-found-2').then(m => ({ default: m.NotFound })));

/** Navigation state a page may be handed by the link that opened it. */
export interface RouteState {
  property?: Property;
  agency?: Agency;
  importDraft?: import('@/types').ImportDraftToPublish;
}

export function useRouteState(): RouteState {
  const { state } = useLocation();
  return (state && typeof state === 'object' ? state : {}) as RouteState;
}

/** Redirect to an app path in the current language, keeping the query string. */
export const Redirect: React.FC<{ to: string; keepQuery?: boolean }> = ({ to, keepQuery = true }) => {
  const { search } = useLocation();
  return <Navigate replace to={localizePath(to) + (keepQuery ? search : '')} />;
};

/** `/` → `/{lang}` — the language the user last chose, or the browser's. */
export const LanguageRedirect: React.FC = () => {
  const { search, hash, state } = useLocation();
  return <Navigate replace to={`/${detectPreferredLanguage()}${search}${hash}`} state={state} />;
};

/**
 * `/:lang/*`. A supported language is applied and its pages render; anything
 * else in that slot is an old unprefixed URL (`/agents/12`), which is moved
 * under the preferred language with its query and hash intact.
 */
export const LanguageGate: React.FC = () => {
  const { lang = '' } = useParams();
  const { pathname, search, hash, state } = useLocation();
  const supported = isLanguageSupported(lang);

  // Before paint, so the first frame of a page is already in its language when
  // the bundle is cached.
  useLayoutEffect(() => {
    if (supported) activateLanguage(lang as LanguageCode);
  }, [lang, supported]);

  if (!supported) {
    return <Navigate replace to={`/${detectPreferredLanguage()}${pathname}${search}${hash}`} state={state} />;
  }
  return (
    <>
      <RememberLastPage />
      <Outlet />
    </>
  );
};

const PageLoader: React.FC = () => <RouteLoader />;

/** `/property/:propertyId` — the listing a card passed along, or fetched. */
export const PropertyRoute: React.FC = () => {
  const { propertyId = '' } = useParams();
  const passed = useRouteState().property;
  // A card's copy is shown at once; the detail page refreshes it itself.
  const usePassed = !!passed && passed.id === propertyId;
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: propertyKeys.detail(propertyId),
    queryFn: () => getProperty(propertyId),
    enabled: !usePassed && !!propertyId,
    placeholderData: undefined,
    // httpClient puts the HTTP status on `statusCode`. A missing listing is
    // final; anything else (network, 5xx) is worth two more tries.
    retry: (count, err) => !isMissing(err) && count < 2,
  });

  const property = usePassed ? passed : data;
  if (!property) {
    // Only a listing the API says does not exist is a 404. A network or
    // server error is not: show it with a retry instead of telling the
    // visitor the listing is gone.
    if (isError && !isMissing(error)) {
      return <RouteLoadError onRetry={() => refetch()} retrying={isFetching} />;
    }
    if (isError || (!isLoading && !usePassed)) return <NotFoundPage />;
    return <PageLoader />;
  }
  return (
    <QueryErrorBoundary>
      <PropertyDetailsPage property={property} />
    </QueryErrorBoundary>
  );
};

/** The API answered that the record does not exist (or the id is malformed). */
function isMissing(error: unknown): boolean {
  const status = (error as { statusCode?: number } | null)?.statusCode;
  return status === 404 || status === 400 || status === 410;
}

/** A detail page that could not be loaded for a reason other than "not found". */
const RouteLoadError: React.FC<{ onRetry: () => void; retrying?: boolean }> = ({ onRetry, retrying }) => {
  const { t } = useTranslation('common');
  return (
    <div role="alert" className="flex min-h-[60vh] items-center justify-center px-4">
      {/* A transient failure must never be indexed as the page's content. */}
      <Helmet>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-neutral-900">
          {t('loadError.title', 'This page could not be loaded')}
        </h1>
        <p className="mt-2 text-neutral-600">
          {t('loadError.description', 'Check your connection and try again. If it keeps happening, our servers may be busy.')}
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-5 rounded-lg bg-primary px-6 py-2 font-medium text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {retrying ? t('loadError.retrying', 'Retrying…') : t('loadError.retry', 'Try again')}
        </button>
      </div>
    </div>
  );
};

/** `/create-listing`, `/create-rental`, `/edit-listing/:propertyId`. */
export const ListingEditorRoute: React.FC<{ kind: 'sale' | 'rent' | 'edit' }> = ({ kind }) => {
  const { propertyId } = useParams();
  const { importDraft } = useRouteState();
  // The form starts from the full, fresh listing. A card's copy (passed in
  // route state) is a search-list shape without the auction venue, link and
  // terms, so editing from it and saving again would erase them.
  const { data, isError, isFetchedAfterMount } = useQuery({
    queryKey: propertyKeys.detail(propertyId ?? ''),
    queryFn: () => getProperty(propertyId!),
    enabled: kind === 'edit' && !!propertyId,
    placeholderData: undefined,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // The form edits the listing as it was when the page opened. Saving refreshes
  // the cached listing; handing that new copy to the form re-seeded it and put
  // the editor back over the success screen until the redirect fired (and a
  // background refetch mid-edit would wipe the seller's changes).
  const [opened, setOpened] = useState<{ for: string; property: Property } | undefined>(undefined);
  const fresh = kind === 'edit' && isFetchedAfterMount ? data : undefined;
  if (fresh && propertyId && opened?.for !== propertyId) setOpened({ for: propertyId, property: fresh });

  if (kind === 'edit') {
    // A listing that cannot be loaded cannot be edited: back to the search.
    const property = opened?.for === propertyId ? opened.property : undefined;
    if (isError && !property) return <Redirect to={paths.search()} keepQuery={false} />;
    if (!property) return <PageLoader />;
    return <SellerDashboard key={property.id} propertyToEdit={property} />;
  }
  return (
    <SellerDashboard
      // A different draft is a different listing — start its form afresh.
      key={importDraft?.draftId ?? kind}
      initialListingType={kind}
      importDraft={importDraft ?? null}
    />
  );
};

/**
 * The agency's slug from the URL — `country/name`, or an id. Old links joined
 * the two with a comma (`serbia,belgrade-homes`).
 */
function normalizeAgencySlug(slug: string): string {
  return slug.replace(',', '/').replace(/\/+$/, '');
}

/** null: the API says there is no such agency. Throws on network/server errors. */
async function fetchAgency(slug: string): Promise<Agency | null> {
  // The token lets the backend recognise the owner (and add them as a member).
  const token = tokenService.getAccessToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const path = slug.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(`${API_CONFIG.BASE_URL}/agencies/${path}`, { headers });
  if (response.status === 404 || response.status === 400) return null;
  const contentType = response.headers.get('content-type');
  if (!response.ok || !contentType?.includes('application/json')) {
    throw new Error(`Agency request failed (${response.status})`);
  }
  const data = await response.json();
  return (data.agency as Agency) ?? null;
}

/** `/agencies/:country/:name` (or `/agencies/:id`) */
export const AgencyRoute: React.FC = () => {
  const slug = normalizeAgencySlug(useParams()['*'] ?? '');
  const passed = useRouteState().agency;
  const [agency, setAgency] = useState<Agency | null | undefined | 'error'>(passed ?? undefined);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (passed) {
      setAgency(passed);
      return;
    }
    let cancelled = false;
    setAgency(undefined);
    fetchAgency(slug)
      .then(
        (result) => { if (!cancelled) setAgency(result); },
        () => { if (!cancelled) setAgency('error'); },
      );
    return () => {
      cancelled = true;
    };
  }, [slug, passed, attempt]);

  if (agency === undefined) return <PageLoader />;
  if (agency === 'error') return <RouteLoadError onRetry={() => setAttempt((n) => n + 1)} />;
  if (agency === null) return <NotFoundPage />;
  return (
    <QueryErrorBoundary>
      <AgencyDetailPage agency={agency} isComplete={!passed} />
    </QueryErrorBoundary>
  );
};

/** Admin pages: admins only; anyone else is sent to the search page. */
export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useAppContext();
  const role = state.currentUser?.role;
  if (role !== UserRole.ADMIN && role !== UserRole.SUPER_ADMIN) {
    return <Redirect to={paths.search()} keepQuery={false} />;
  }
  return <>{children}</>;
};

/** Pages that need a signed-in user; others see the search page instead. */
export const SignedInRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useAppContext();
  if (!state.isAuthenticated) {
    return <Redirect to={paths.search()} keepQuery={false} />;
  }
  return <>{children}</>;
};

/**
 * Sign-in pages (`/login`, `/register`): for signed-out visitors only. A
 * signed-in user (the session is restored before any route renders) is sent
 * back to the last page they had open, else home — never shown the form again.
 */
export const SignedOutRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useAppContext();
  if (state.isAuthenticated) {
    return <Redirect to={signedInLandingPage(readLastPage(), paths.home())} keepQuery={false} />;
  }
  return <>{children}</>;
};

/** `/login`, `/register` — the auth modal over the search page. */
export const AuthModalRoute: React.FC<{ view: 'login' | 'signup' }> = ({ view }) => {
  const { dispatch } = useAppContext();
  const onToggleSidebar = useOpenSidebar();
  useEffect(() => {
    dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view } });
  }, [dispatch, view]);
  return (
    <QueryErrorBoundary>
      <SearchPage onToggleSidebar={onToggleSidebar} />
    </QueryErrorBoundary>
  );
};
