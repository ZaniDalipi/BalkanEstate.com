/**
 * Characterization of the app sidebar before its split: the markup for a
 * visitor with the drawer closed and for a signed-in admin with the drawer
 * open on the inbox with unread messages (snapshots); where each entry goes
 * and which way the page moves; signed-in-only entries asking a visitor to
 * sign in; the entry already showing only closing the drawer; the search
 * opening on the map; new listing, plans, logout, tips and login; the tools
 * group; Escape and the scrim; and warming a page's code on intent. The
 * shared test i18n renders translation keys.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const m = vi.hoisted(() => ({
  app: { state: { isAuthenticated: false, currentUser: null as null | Record<string, unknown> }, logout: vi.fn() },
  route: { view: 'search', detail: null as null | string },
  navigate: vi.fn(), preloadView: vi.fn(), openPanel: vi.fn(), updateSearchPageState: vi.fn(),
  openAuth: vi.fn(), unread: 0,
}));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => m.app }));
vi.mock('@/src/app/router/useRouteView', () => ({ useRouteView: () => m.route }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: m.navigate }));
vi.mock('@/app/navigation/routePreload', () => ({ preloadView: m.preloadView }));
vi.mock('@/src/features/hints', () => ({ useHintsStore: (select: (s: { openPanel: () => void }) => unknown) => select({ openPanel: m.openPanel }) }));
vi.mock('@/src/features/search', () => ({ updateSearchPageState: m.updateSearchPageState }));
vi.mock('@/src/features/messaging', () => ({ useConversations: () => [], unreadTotal: () => m.unread }));
vi.mock('@/src/app/store/dialogsStore', () => ({ dialogActions: { openAuth: m.openAuth } }));
vi.mock('@/src/shared/components/layout/LanguageSwitcher', () => ({ default: () => <div data-testid="language" /> }));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({ default: ({ alt }: { alt: string }) => <img alt={alt} /> }));

import Sidebar from '@/src/app/layout/Sidebar';

const signIn = (role = 'buyer', avatarUrl?: string) => {
  m.app.state.isAuthenticated = true;
  m.app.state.currentUser = { id: 'u1', name: 'Vera', role, avatarUrl, gender: 'female' };
};
const show = (isOpen = true, onClose = vi.fn()) => ({ onClose, ...render(<Sidebar isOpen={isOpen} onClose={onClose} />) });
const label = (name: string) => screen.getByLabelText(name);

describe('Sidebar (characterization)', () => {
  beforeEach(() => {
    m.app.state = { isAuthenticated: false, currentUser: null };
    m.route = { view: 'search', detail: null };
    m.unread = 0;
    [m.app.logout, m.navigate, m.preloadView, m.openPanel, m.updateSearchPageState, m.openAuth].forEach(f => f.mockReset());
  });

  it('a visitor, drawer closed', () => {
    const { container } = show(false);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a signed-in admin, drawer open on the inbox with 120 unread', () => {
    signIn('admin', 'https://img.example.test/me.jpg');
    m.route = { view: 'inbox', detail: null };
    m.unread = 120;
    const { container } = show(true);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('goes forward to an entry below and back to one above, then closes the drawer', () => {
    const { onClose } = show();
    fireEvent.click(screen.getByText('nav:villas'));
    expect(m.navigate).toHaveBeenLastCalledWith(expect.stringContaining('villa'), { direction: 'forward' });
    fireEvent.click(screen.getByText('nav:home'));
    expect(m.navigate.mock.calls[1][1]).toEqual({ direction: 'back' });
    expect(m.preloadView).toHaveBeenCalledWith('home');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('asks a visitor to sign in for signed-in-only entries', () => {
    const { onClose } = show();
    fireEvent.click(screen.getByText('nav:savedProperties'));
    fireEvent.click(screen.getByText('nav:inbox'));
    expect(m.openAuth).toHaveBeenCalledTimes(2);
    expect(m.openAuth.mock.calls[0]).toEqual([]);
    expect(m.navigate).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('only closes for the entry already showing, unless a detail page is open; search opens on the map', () => {
    const { onClose } = show();
    fireEvent.click(screen.getByText('nav:search'));
    expect(m.navigate).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
    m.route = { view: 'search', detail: 'property' };
    show();
    fireEvent.click(screen.getAllByText('nav:search')[1]);
    expect(m.updateSearchPageState).toHaveBeenCalledWith({ mobileView: 'map' });
    expect(m.navigate).toHaveBeenCalledTimes(1);
  });

  it('new listing: sign up for a visitor, the composer rising for a member', () => {
    show();
    fireEvent.click(label('nav:createNewListing'));
    expect(m.openAuth).toHaveBeenCalledWith('signup');
    signIn();
    show();
    fireEvent.click(screen.getAllByLabelText('nav:createNewListing')[1]);
    expect(m.navigate).toHaveBeenCalledWith(expect.any(String), { direction: 'forward' });
  });

  it('plans, analytics (members only), account and logout', () => {
    show();
    expect(screen.queryByText('nav:analytics')).toBeNull();
    fireEvent.click(label('nav:viewSubscription'));
    expect(m.navigate).toHaveBeenCalledTimes(1);
    signIn();
    m.navigate.mockReset();
    show();
    fireEvent.click(screen.getByText('nav:analytics'));
    fireEvent.click(screen.getByText('nav:myAccount'));
    expect(m.navigate).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByText('auth:buttons.logout'));
    expect(m.app.logout).toHaveBeenCalledTimes(1);
    expect(m.navigate).toHaveBeenCalledTimes(2);
  });

  it('logging out elsewhere dissolves to the search', () => {
    signIn();
    m.route = { view: 'blog', detail: null };
    show();
    fireEvent.click(screen.getByText('auth:buttons.logout'));
    expect(m.navigate).toHaveBeenCalledWith(expect.any(String), { direction: 'morph' });
  });

  it('tips, login, the logo, the close button, Escape and the scrim', () => {
    const { onClose, container } = show();
    fireEvent.click(screen.getByText('common:hints.ui.title'));
    expect(m.openPanel).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('nav:loginRegister'));
    expect(m.openAuth).toHaveBeenCalledWith('login');
    fireEvent.click(label('nav:goToHome'));
    expect(m.navigate).toHaveBeenCalledWith(expect.any(String), { direction: 'back' });
    fireEvent.click(label('nav:closeMenu'));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(container.querySelector('div[aria-hidden="true"]')!);
    expect(onClose).toHaveBeenCalledTimes(6);
  });

  it('ignores Escape while closed', () => {
    const { onClose } = show(false);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('opens the tools group and goes to a tool', () => {
    m.route = { view: 'valuation', detail: null };
    show();
    const header = screen.getByText('nav:extras').closest('button')!;
    expect(header.getAttribute('aria-expanded')).toBe('false');
    expect(header.className).toContain('bg-primary-light');
    fireEvent.click(header);
    expect(header.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByText('nav:mortgageCalculator'));
    expect(m.navigate).toHaveBeenCalledWith(expect.any(String), { direction: 'forward' });
  });

  it('warms a page on pointer enter, pointer down and focus', () => {
    show();
    const rentals = screen.getByText('nav:rentals').closest('button')!;
    fireEvent.pointerEnter(rentals);
    fireEvent.pointerDown(rentals);
    fireEvent.focus(rentals);
    expect(m.preloadView.mock.calls).toEqual([['rentals'], ['rentals'], ['rentals']]);
  });
});
