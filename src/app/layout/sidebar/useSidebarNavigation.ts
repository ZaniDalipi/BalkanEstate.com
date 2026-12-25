import { useCallback } from 'react';
import type { AppView } from '@/src/shared/types/models';
import type { NavigationDirection } from '@/app/navigation/navHistory';
import { navigate } from '@/src/app/router/navigation';
import type { DetailKind } from '@/src/app/router/useRouteView';
import { preloadView } from '@/app/navigation/routePreload';
import { AUTH_REQUIRED_VIEWS, directionFor, isNavigationNeeded, resolveRoute } from '@/app/navigation/sidebarNavigation';
import { createLogger } from '@/src/infrastructure/monitoring/logger';
import { updateSearchPageState } from '@/src/features/search';
import { dialogActions } from '@/src/app/store/dialogsStore';

const navLogger = createLogger('SidebarNav');

interface Options {
  activeView: AppView;
  detail: DetailKind | null | undefined;
  isAuthenticated: boolean;
  logout: () => void;
  onClose: () => void;
}

/** What the drawer's entries do: go to a page (or ask to sign in), new listing, plans, log out. */
export function useSidebarNavigation({ activeView, detail, isAuthenticated, logout, onClose }: Options) {

  /**
   * Navigate to a sidebar destination.
   *
   * Everything a tap has to do happens in one place, in one commit, with no
   * animation in front of it: the route changes and the drawer closes
   * together, so the destination is on screen in the frame after the tap
   * rather than at the end of a transition.
   */
  const navigateTo = useCallback((
      view: AppView,
      options?: { direction?: NavigationDirection },
  ) => {
      if (AUTH_REQUIRED_VIEWS.has(view) && !isAuthenticated) {
          dialogActions.openAuth();
          onClose();
          return;
      }

      const route = resolveRoute(view);
      if (!route.isValid || !route.path) {
          // A destination with no route would be pushed to the URL as
          // `/undefined` and resolved to the not-found page — a dead end
          // dressed up as a navigation. Stay put instead.
          navLogger.error('Blocked navigation to a view with no route', { view, error: route.error });
          onClose();
          return;
      }

      // Tapping the entry you are already on: no history entry, no
      // transition against an identical page, just close the drawer.
      const needed = isNavigationNeeded(view, { activeView, detail });
      if (!needed) {
          onClose();
          return;
      }

      // Last chance to warm the chunk. Usually a no-op — the pointer that
      // pressed this row already started the fetch — but a keyboard
      // activation or a synthetic click never sent a pointer event.
      preloadView(view);

      const direction = options?.direction ?? directionFor(activeView, view);

      // On mobile/tablet, always open the property search on the map
      // first so users land on the map when navigating in from the
      // sidebar. The rentals view manages its own mobileView (defaults
      // to map).
      if (view === 'search') {
          updateSearchPageState({ mobileView: 'map' });
      }

      navigate(route.path, { direction });

      onClose();
  }, [activeView, detail, isAuthenticated, onClose]);

  const handleNavClick = useCallback((view: AppView) => navigateTo(view), [navigateTo]);

  const handleNewListingClick = useCallback(() => {
      if (!isAuthenticated) {
          dialogActions.openAuth('signup');
          onClose();
          return;
      }
      // Forward, so `ViewTransition` resolves it to the sheet motion the
      // composer already uses everywhere else: it rises over the page that
      // opened it rather than replacing it sideways.
      navigateTo('create-listing', { direction: 'forward' });
  }, [isAuthenticated, navigateTo, onClose]);

  const handleSubscriptionClick = useCallback(() => navigateTo('pricing'), [navigateTo]);

  const handleLogout = useCallback(() => {
      // Logging out first, and unconditionally: `navigateTo` declines to move
      // when you are already on the destination, and signing out while the
      // search page is open is exactly that case.
      logout();
      // A change of who you are, not a step through the app — it dissolves.
      navigateTo('search', { direction: 'morph' });
  }, [logout, navigateTo]);

  // Luxury villas are their own curated market (for rent OR for sale), so the

  return { navigateTo, handleNavClick, handleNewListingClick, handleSubscriptionClick, handleLogout };
}
