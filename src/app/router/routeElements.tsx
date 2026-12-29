/**
 * Route elements that do more than render a page: resolve the language, load
 * the record a detail URL names, guard a page, or redirect an old URL.
 *
 * Each reads what it needs from the URL (`useParams`) and optionally from the
 * navigation state a link passed along (`useLocation().state`) — the listing a
 * card already had, say — but never depends on it: a reload or a shared link
 * carries no state and must land on the same page.
 */

import React, { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAppContext } from '@/context/AppContext';
import { UserRole } from '@/types';
import { DetailPageSkeleton } from '@/src/shared/components/ui/DetailPageSkeleton';
import { isLanguageSupported, type LanguageCode } from '@/src/i18n';
import { activateLanguage, detectPreferredLanguage } from '@/src/utils/languageRouting';
import { QueryErrorBoundary } from '@/src/app/components/QueryErrorBoundary';
import { tokenService } from '@/src/shared/api/tokenService';
import { getProperty, propertyKeys } from '@/src/features/properties/api';
import { loadedPropertyDetails, routeImporters } from '@/src/app/navigation/routePreload';
import { lazyWithRetry } from './lazyWithRetry';
import { localizePath } from './navigation';
import { paths } from './paths';
import { useOpenSidebar } from './layoutContext';
import { readLastPage } from './lastPage';
import { EditListingRoute } from './EditListingRoute';
import { NotFoundPage, RouteLoadError } from './RouteLoadError';
import { useRouteState } from './useRouteState';
import { RememberLastPage } from './RememberLastPage';
import { signedInLandingPage } from '@/src/shared/auth/authReturn';

const PropertyDetailsPage = lazyWithRetry(routeImporters.propertyDetails);
const SellerDashboard = lazy(() => import('@/src/features/seller/components/SellerDashboard'));
const SearchPage = lazy(() => import('@/src/features/search/components').then(m => ({ default: m.SearchPage })));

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

/** `/property/:propertyId` — the listing a card passed along, or fetched. */
export const PropertyRoute: React.FC = () => {
  const { propertyId = '' } = useParams();
  // Chosen once: swapping it later would remount the page.
  const [DetailsPage] = useState(() => loadedPropertyDetails() ?? PropertyDetailsPage);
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
    return <DetailPageSkeleton />;
  }
  return (
    <QueryErrorBoundary>
      <Suspense fallback={<DetailPageSkeleton />}>
        <DetailsPage property={property} />
      </Suspense>
    </QueryErrorBoundary>
  );
};

/** The API answered that the record does not exist (or the id is malformed). */
function isMissing(error: unknown): boolean {
  const status = (error as { statusCode?: number } | null)?.statusCode;
  return status === 404 || status === 400 || status === 410;
}

/** `/create-listing`, `/create-rental`, `/edit-listing/:propertyId`. */
export const ListingEditorRoute: React.FC<{ kind: 'sale' | 'rent' | 'edit' }> = ({ kind }) => {
  const { importDraft } = useRouteState();
  if (kind === 'edit') return <EditListingRoute />;
  return (
    <SellerDashboard
      // A different draft is a different listing — start its form afresh.
      key={importDraft?.draftId ?? kind}
      initialListingType={kind}
      importDraft={importDraft ?? null}
    />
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
