import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../providers/AppContext';
import { AppView, UserRole } from '../../shared/types/models';
import type { NavigationDirection } from '@/app/navigation/navHistory';
import { navigate } from '@/src/app/router/navigation';
import { useRouteView } from '@/src/app/router/useRouteView';
import { preloadView } from '@/app/navigation/routePreload';
import {
  AUTH_REQUIRED_VIEWS,
  directionFor,
  isNavigationNeeded,
  resolveRoute,
} from '@/app/navigation/sidebarNavigation';
import { createLogger } from '../../infrastructure/monitoring/logger';
import { LogoIcon, UsersIcon, XMarkIcon, ChevronDownIcon, ChevronUpIcon } from '../../shared/icons';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import UserAvatar from '../../shared/components/avatar/UserAvatar';
import { useHintsStore } from '@/src/features/hints';
import { updateSearchPageState } from '@/src/features/search';
import { SoftIcon, NavPicture, type NavPictureName } from '@/src/shared/illustrations';

const navLogger = createLogger('SidebarNav');

/**
 * Warm the chunk behind a destination as soon as the user shows intent.
 *
 * `pointerenter` covers a mouse on its way to the row; `pointerdown` covers a
 * finger, which is the case that matters — a tap holds for 80-200ms between
 * down and click, and that is the whole fetch for a chunk already in the HTTP
 * cache. The alternative is starting the fetch on click, where it lands inside
 * the page transition and gets captured as an empty frame.
 */
function preloadHandlers(view: AppView) {
  const warm = () => preloadView(view);
  return { onPointerEnter: warm, onPointerDown: warm, onFocus: warm };
}

/**
 * A 3D nav illustration from public/images/nav. Drawn larger than the 20px
 * icon box so its detail survives, without shifting the label. Hovering a
 * row magnifies it Dock-style — see `.sidebar-dock` in src/index.css.
 */
const NavImage: React.FC<{ name: NavPictureName }> = ({ name }) => (
  <NavPicture name={name} className="nav-dock-icon w-7 h-7 max-w-none -m-1" />
);

const NavItem: React.FC<{
  view: AppView;
  label: string;
  icon: React.ReactNode;
  activeView: AppView;
  onClick: (view: AppView) => void;
  badge?: number;
}> = ({ view, label, icon, activeView, onClick, badge }) => {
  const isActive = view === activeView;
  return (
    <button
      onClick={() => onClick(view)}
      {...preloadHandlers(view)}
      aria-label={badge && badge > 0 ? `${label} (${badge} unread)` : label}
      aria-current={isActive ? 'page' : undefined}
      className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left md:justify-center group-hover:md:justify-start relative min-h-[44px] landscape:min-h-[36px] ${
        isActive
          ? 'bg-primary-light text-primary-dark'
          : 'text-neutral-700 hover:bg-neutral-100'
      }`}
    >
      <div className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-primary' : 'text-neutral-700'} relative`} aria-hidden="true">
        {icon}
        {badge && badge > 0 && (
          <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ring-2 ring-white shadow" aria-hidden="true">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{label}</span>
    </button>
  );
};

// Tools Section Component with expandable menu
const ToolsSection: React.FC<{
  activeView: AppView;
  onNavClick: (view: AppView) => void;
}> = ({ activeView, onNavClick }) => {
  const { t } = useTranslation(['nav']);
  const [isExpanded, setIsExpanded] = useState(false);

  const toolItems = [
    { view: 'valuation' as AppView, label: t('nav:valuation'), icon: <SoftIcon name="moneybag" className="nav-dock-icon w-6 h-6 max-w-none -m-0.5" /> },
    { view: 'mortgage-calculator' as AppView, label: t('nav:mortgageCalculator'), icon: <SoftIcon name="calculator" className="nav-dock-icon w-6 h-6 max-w-none -m-0.5" /> },
  ];

  const isToolActive = toolItems.some(item => item.view === activeView);

  return (
    <div className="mt-1">
      {/* Tools Header - Expandable */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left md:justify-center group-hover:md:justify-start min-h-[44px] landscape:min-h-[36px] ${
          isToolActive ? 'bg-primary-light text-primary-dark' : 'text-neutral-700 hover:bg-neutral-100'
        }`}
      >
        <div className="w-5 h-5 flex-shrink-0" aria-hidden="true">
          <NavImage name="tools" />
        </div>
        <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm flex-1">{t('nav:extras')}</span>
        <div className="md:hidden group-hover:md:block">
          {isExpanded ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
        </div>
      </button>

      {/* Expandable Items */}
      <div className={`overflow-hidden transition-all duration-200 ${isExpanded ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="pl-4 space-y-0.5 pt-0.5">
          {toolItems.map(item => (
            <button
              key={item.view}
              onClick={() => onNavClick(item.view)}
              {...preloadHandlers(item.view)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition-colors w-full text-left md:justify-center group-hover:md:justify-start text-sm ${
                activeView === item.view
                  ? 'bg-primary-light text-primary-dark'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <div className={`w-4 h-4 flex-shrink-0 ${activeView === item.view ? 'text-primary' : 'text-neutral-600'}`}>
                {item.icon}
              </div>
              <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation(['nav', 'common', 'auth']);
    const openHints = useHintsStore((s) => s.openPanel);
    const { state, dispatch, logout } = useAppContext();
    const { isAuthenticated, currentUser, conversations } = state;
    const { view: activeView, detail } = useRouteView();

    // Calculate total unread messages using the per-conversation unread count fields
    const totalUnreadCount = conversations.reduce((total, conversation) => {
        const isBuyer = String(conversation.buyerId) === String(currentUser?.id);
        const unread = isBuyer ? (conversation.buyerUnreadCount || 0) : (conversation.sellerUnreadCount || 0);
        return total + unread;
    }, 0);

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
            dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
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
    }, [activeView, detail, dispatch, isAuthenticated, onClose]);

    const handleNavClick = useCallback((view: AppView) => navigateTo(view), [navigateTo]);

    const handleNewListingClick = useCallback(() => {
        if (!isAuthenticated) {
            dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
            onClose();
            return;
        }
        // Forward, so `ViewTransition` resolves it to the sheet motion the
        // composer already uses everywhere else: it rises over the page that
        // opened it rather than replacing it sideways.
        navigateTo('create-listing', { direction: 'forward' });
    }, [dispatch, isAuthenticated, navigateTo, onClose]);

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
    // entry is always visible — a permanent home in the sidebar.
    const baseNavItems = [
      { view: 'home' as AppView, label: t('nav:home'), icon: <NavImage name="home" /> },
      { view: 'search' as AppView, label: t('nav:search'), icon: <NavImage name="buy" /> },
      { view: 'rentals' as AppView, label: t('nav:rentals'), icon: <NavImage name="rent" /> },
      { view: 'villas' as AppView, label: t('nav:villas'), icon: <NavImage name="villas" /> },
      { view: 'explore-cities' as AppView, label: t('nav:exploreCities'), icon: <NavImage name="explore" /> },
      { view: 'saved-searches' as AppView, label: t('nav:savedSearches'), icon: <NavImage name="saved-searches" /> },
      { view: 'saved-properties' as AppView, label: t('nav:savedProperties'), icon: <NavImage name="saved" /> },
      { view: 'agents' as AppView, label: t('nav:topAgents'), icon: <NavImage name="agents" /> },
      { view: 'agencies' as AppView, label: t('nav:agencies'), icon: <NavImage name="agencies" /> },
      { view: 'business-directory' as AppView, label: t('nav:businessDirectory'), icon: <NavImage name="business" /> },
      { view: 'developments' as AppView, label: t('nav:developments', 'Residences'), icon: <SoftIcon name="building" className="nav-dock-icon w-7 h-7 max-w-none -m-1" /> },
      { view: 'how-it-works' as AppView, label: t('nav:howItWorks'), icon: <NavImage name="how-it-works" /> },
      { view: 'blog' as AppView, label: t('nav:blog', 'Blog & Articles'), icon: <NavImage name="blog" /> },
    ];

    // Add admin panel for admin users
    const navItems = currentUser?.role === 'admin' || currentUser?.role === 'super_admin'
      ? [...baseNavItems, { view: 'admin' as AppView, label: t('nav:adminPanel'), icon: <SoftIcon name="shield" className="nav-dock-icon w-7 h-7 max-w-none -m-1" /> }]
      : baseNavItems;

    // Close sidebar on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    return (
        <>
            {/* Overlay for mobile.
                The scrim and the drawer sit above the app chrome (`z-[1290]`
                and `z-[1300]`), not below it. The page's own floating controls
                are not modest about their stacking — the map's search pill and
                its List/Map switch are `z-[100]`, the header is `z-[1000]` —
                so at the drawer's old `z-50` they all punched straight through
                an open menu: the search bar sat over the top of it and the
                List/Map pill floated across the middle of the links. Anything
                the drawer covers now goes behind it, dimmed, which is the whole
                point of a scrim. Modals stay above at `z-[5000]`, and the
                desktop rail keeps `md:z-50` — it is permanent chrome that a
                full-screen editor is entitled to cover.
                `invisible` when closed, not just `opacity-0`: this is a
                full-viewport `backdrop-blur`, and an element at zero opacity
                is still painted, so the blur was being resampled over the
                whole screen on every frame for the entire session — while
                showing nothing. `visibility` is transitioned alongside
                opacity so the fade out is kept: it flips to hidden only once
                the transition finishes, and back to visible as soon as it
                starts. */}
            <div
                className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[1290] md:hidden transition-[opacity,visibility] duration-200 ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}
                onClick={onClose}
                aria-hidden="true"
            ></div>

            {/* Sidebar */}
            <aside
                className={`fixed top-0 left-0 h-full bg-white border-r border-neutral-200 md:z-50 flex flex-col sidebar-dock transition-transform duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)] group overflow-hidden ${isOpen ? 'z-[1300] translate-x-0 w-64' : 'z-50 -translate-x-full w-64 invisible md:visible'} md:w-(--sidebar-rail-w) md:translate-x-0 hover:md:w-[calc(16rem+env(safe-area-inset-left,0px))]`}
                aria-label={t('nav:mainNavigation', 'Main navigation')}
                style={{
                  paddingTop: 'env(safe-area-inset-top, 0px)',
                  paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                  paddingLeft: 'env(safe-area-inset-left, 0px)',
                  WebkitBackfaceVisibility: 'hidden',
                  // Promoted only while it is the thing moving. Left on
                  // permanently it would keep a full-height layer alive behind
                  // the desktop rail for the whole session, which is what
                  // `will-change` is explicitly not for.
                  willChange: isOpen ? 'transform' : undefined,
                }}
            >
                <div className="flex items-center justify-between p-3 h-[56px] landscape:h-11 border-b border-neutral-200 flex-shrink-0 md:justify-center group-hover:md:justify-start">
                    <button
                        onClick={() => handleNavClick('home')}
                        {...preloadHandlers('home')}
                        className="flex items-center space-x-2"
                        aria-label={t('nav:goToHome', 'Go to home page')}
                    >
                        <LogoIcon className="w-7 h-7 text-primary flex-shrink-0" aria-hidden="true" />
                        {/* A span, not an h1: the sidebar is on every page, and the
                            page's own heading should be its only h1. */}
                        <span className="text-lg font-bold text-neutral-800 dock-label md:hidden group-hover:md:inline whitespace-nowrap">
                            Balkan<span className="text-primary">Estate</span><sup className="text-primary text-xs font-bold ml-0.5">AI</sup>
                        </span>
                    </button>
                    <button
                        onClick={onClose}
                        className="md:hidden p-1 text-neutral-700 hover:text-neutral-800"
                        aria-label={t('nav:closeMenu', 'Close navigation menu')}
                    >
                        <XMarkIcon className="w-5 h-5" aria-hidden="true" />
                    </button>
                </div>

                <nav className="flex-grow p-1.5 space-y-0.5 overflow-y-auto">
                    {navItems.map(item => (
                         <NavItem
                            key={item.view}
                            view={item.view}
                            label={item.label}
                            icon={item.icon}
                            activeView={activeView}
                            onClick={handleNavClick}
                            badge={item.view === 'inbox' ? totalUnreadCount : undefined}
                        />
                    ))}

                    {/* Tools Section */}
                    <ToolsSection
                        activeView={activeView}
                        onNavClick={handleNavClick}
                    />

                     <div className="px-1.5 pt-1.5 mt-1.5 border-t border-neutral-100 space-y-0.5">
                        <button
                            onClick={handleNewListingClick}
                            {...preloadHandlers('create-listing')}
                            className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-white bg-secondary min-h-[44px] landscape:min-h-[36px] hover:bg-opacity-90 md:justify-center group-hover:md:justify-start"
                            aria-label={t('nav:createNewListing', 'Create a new listing')}
                        >
                            <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="new-listing" /></div>
                            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">+ {t('nav:newListing')}</span>
                        </button>
                        <button
                            onClick={handleSubscriptionClick}
                            {...preloadHandlers('pricing')}
                            className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start text-neutral-700 hover:bg-neutral-100`}
                            aria-label={t('nav:viewSubscription', 'View subscription plans')}
                        >
                            <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="subscription" /></div>
                            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:subscription')}</span>
                        </button>
                        {isAuthenticated && (
                            <button
                                onClick={() => handleNavClick('analytics')}
                                {...preloadHandlers('analytics')}
                                className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start ${
                                    activeView === 'analytics'
                                        ? 'bg-primary-light text-primary-dark'
                                        : 'text-neutral-700 hover:bg-neutral-100'
                                }`}
                                aria-label={t('nav:viewAnalytics', 'View analytics dashboard')}
                                aria-current={activeView === 'analytics' ? 'page' : undefined}
                            >
                                <div className="w-5 h-5 flex-shrink-0" aria-hidden="true">
                                    <NavImage name="analytics" />
                                </div>
                                <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:analytics')}</span>
                            </button>
                        )}
                        <button
                            onClick={() => handleNavClick('inbox')}
                            {...preloadHandlers('inbox')}
                            className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start relative ${
                                activeView === 'inbox'
                                    ? 'bg-primary-light text-primary-dark'
                                    : 'text-neutral-700 hover:bg-neutral-100'
                            }`}
                            aria-label={totalUnreadCount > 0 ? t('nav:inboxWithUnread', 'Inbox ({{count}} unread)', { count: totalUnreadCount }) : t('nav:inbox')}
                            aria-current={activeView === 'inbox' ? 'page' : undefined}
                        >
                            <div className="w-5 h-5 flex-shrink-0 relative" aria-hidden="true">
                                <NavImage name="inbox" />
                                {totalUnreadCount > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ring-2 ring-white shadow" aria-hidden="true">
                                        {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                                    </span>
                                )}
                            </div>
                            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:inbox')}</span>
                        </button>
                    </div>
                </nav>

                <div className="p-1.5 border-t border-neutral-200 flex-shrink-0 space-y-0.5">
                    {/* Tips: every easy-to-miss action, listed */}
                    <button
                        onClick={() => { openHints(); onClose(); }}
                        className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] text-neutral-700 hover:bg-neutral-100 md:justify-center group-hover:md:justify-start"
                        aria-label={t('common:hints.ui.menuLabel', 'Tips: things you can do')}
                    >
                        <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><SoftIcon name="lightbulb" className="nav-dock-icon w-6 h-6 max-w-none -m-0.5" /></div>
                        <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('common:hints.ui.title', 'Tips')}</span>
                    </button>
                    {/* Language Switcher */}
                    <LanguageSwitcher variant="sidebar" />

                    {isAuthenticated && currentUser ? (
                        <div className="space-y-0.5">
                             <button
                                onClick={() => handleNavClick('account')}
                                {...preloadHandlers('account')}
                                className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start ${
                                    activeView === 'account'
                                    ? 'bg-primary-light text-primary-dark'
                                    : 'text-neutral-700 hover:bg-neutral-100'
                                }`}
                                aria-label={t('nav:goToAccount', 'Go to my account')}
                                aria-current={activeView === 'account' ? 'page' : undefined}
                            >
                                {currentUser.avatarUrl ? (
                                    <div className="w-5 h-5 flex-shrink-0 rounded-full overflow-hidden bg-neutral-100">
                                    <UserAvatar src={currentUser.avatarUrl} alt={t('nav:userAvatar', 'User avatar')} gender={currentUser.gender} seed={currentUser.id || currentUser.name} avatarOptions={currentUser.avatarOptions} className="w-full h-full object-cover" />
                                    </div>
                                ) : (
                                    // No photo of their own yet: the branded account icon
                                    <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="account" /></div>
                                )}
                                <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:myAccount')}</span>
                            </button>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] text-red-600 hover:bg-red-50 md:justify-center group-hover:md:justify-start"
                                aria-label={t('auth:logoutAccount', 'Log out of your account')}
                            >
                                <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="logout" /></div>
                                <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('auth:buttons.logout')}</span>
                            </button>
                        </div>
                    ) : (
                         <button
                            onClick={() => { dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } }); onClose(); }}
                            className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] text-neutral-700 hover:bg-neutral-100 md:justify-center group-hover:md:justify-start"
                            aria-label={t('nav:loginOrRegister', 'Login or register an account')}
                         >
                            <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="account" /></div>
                            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:loginRegister')}</span>
                        </button>
                    )}
                </div>
            </aside>
        </>
    );
};

export default Sidebar;