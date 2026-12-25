import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../providers/AppContext';
import { useRouteView } from '@/src/app/router/useRouteView';
import { useHintsStore } from '@/src/features/hints';
import { unreadTotal, useConversations } from '@/src/features/messaging';
import { dialogActions } from '@/src/app/store/dialogsStore';
import { NavItem } from './sidebar/NavItem';
import { ToolsSection } from './sidebar/ToolsSection';
import { SidebarBrand } from './sidebar/SidebarBrand';
import { SidebarActions } from './sidebar/SidebarActions';
import { SidebarFooter } from './sidebar/SidebarFooter';
import { sidebarNavItems } from './sidebar/sidebarNavItems';
import { useSidebarNavigation } from './sidebar/useSidebarNavigation';

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

/** The app's navigation: a drawer on a phone, a rail that widens on hover from `md`. */
const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation(['nav', 'common', 'auth']);
    const openHints = useHintsStore((s) => s.openPanel);
    const { state, logout } = useAppContext();
    const { isAuthenticated, currentUser } = state;
    const conversations = useConversations();
    const { view: activeView, detail } = useRouteView();
    const { handleNavClick, handleNewListingClick, handleSubscriptionClick, handleLogout } =
        useSidebarNavigation({ activeView, detail, isAuthenticated, logout, onClose });

    // Calculate total unread messages using the per-conversation unread count fields
    const totalUnreadCount = unreadTotal(conversations, currentUser?.id);
    const navItems = sidebarNavItems(t, currentUser?.role);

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
                <SidebarBrand onHome={() => handleNavClick('home')} onClose={onClose} />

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

                    <SidebarActions
                        activeView={activeView}
                        isAuthenticated={isAuthenticated}
                        totalUnreadCount={totalUnreadCount}
                        onNavClick={handleNavClick}
                        onNewListing={handleNewListingClick}
                        onSubscription={handleSubscriptionClick}
                    />
                </nav>

                <SidebarFooter
                    activeView={activeView}
                    currentUser={currentUser}
                    isAuthenticated={isAuthenticated}
                    onTips={() => { openHints(); onClose(); }}
                    onAccount={() => handleNavClick('account')}
                    onLogout={handleLogout}
                    onLogin={() => { dialogActions.openAuth('login'); onClose(); }}
                />
            </aside>
        </>
    );
};

export default Sidebar;
