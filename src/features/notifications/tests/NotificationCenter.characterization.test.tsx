/**
 * Characterization tests for the notification bell, written before the P3-B4
 * move and kept unchanged after it (apart from the import path the move
 * rewrites): the badge, the list, the requests for reading and marking, the
 * click-through, socket updates and the one-time listing-limit refresh.
 * The test i18n setup renders translation keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import NotificationCenter from '@/src/features/notifications/presentation/components/NotificationCenter';

const h = vi.hoisted(() => ({
  apiRequest: vi.fn(),
  navigate: vi.fn(),
  checkAuthStatus: vi.fn(),
  socketHandlers: [] as Array<(data: unknown) => void>,
  isAuthenticated: true,
}));

vi.mock('@/src/infrastructure/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/infrastructure/api')>()),
  apiRequest: h.apiRequest,
}));
vi.mock('@/src/infrastructure/realtime/socketService', () => ({
  socketService: {
    onNewNotification: (handler: (data: unknown) => void) => {
      h.socketHandlers.push(handler);
      return () => { h.socketHandlers = h.socketHandlers.filter(x => x !== handler); };
    },
  },
}));
vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: h.navigate,
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: h.isAuthenticated }, checkAuthStatus: h.checkAuthStatus }),
}));

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const LIST = [
  { _id: 'n1', type: 'price_drop', title: 'Price drop', message: 'Flat is cheaper', isRead: false, createdAt: minutesAgo(5), data: { propertyId: 'p1', actionLabel: 'View' } },
  { _id: 'n2', type: 'system', title: 'Welcome', message: 'Hello', isRead: true, createdAt: minutesAgo(60 * 30) },
];
let unread = 3;
let recent: unknown[] = [];

beforeEach(() => {
  unread = 3;
  recent = [];
  h.isAuthenticated = true;
  h.socketHandlers = [];
  h.navigate.mockClear();
  h.checkAuthStatus.mockReset().mockResolvedValue(undefined);
  h.apiRequest.mockReset().mockImplementation(async (endpoint: string) => {
    if (endpoint === '/notifications/unread-count') return { count: unread };
    if (endpoint === '/notifications?limit=5') return { notifications: recent };
    if (endpoint === '/notifications?limit=20') return { notifications: LIST };
    return {};
  });
  vi.stubGlobal('Notification', { permission: 'default' });
});
afterEach(() => vi.unstubAllGlobals());

const calls = () => h.apiRequest.mock.calls.map(([endpoint, options]) => [endpoint, options ?? null]);
const bell = () => screen.getByRole('button', { name: 'common:notifications' });
const openList = async () => {
  fireEvent.click(bell());
  await screen.findByText('Price drop');
};

describe('notification center', () => {
  it('shows nothing to a visitor who is not signed in', () => {
    h.isAuthenticated = false;
    const { container } = render(<NotificationCenter />);
    expect(container.innerHTML).toBe('');
    expect(h.apiRequest).not.toHaveBeenCalled();
  });

  it('loads the unread count and the recent check on mount', async () => {
    render(<NotificationCenter />);
    await waitFor(() => expect(bell().textContent).toBe('3'));
    expect(calls()).toMatchSnapshot();
  });

  it('caps the badge at 99+', async () => {
    unread = 120;
    render(<NotificationCenter />);
    await waitFor(() => expect(bell().textContent).toBe('99+'));
  });

  it('lists the notifications when opened', async () => {
    render(<NotificationCenter />);
    await openList();
    expect(bell().getAttribute('aria-expanded')).toBe('true');
    const list = bell().parentElement as HTMLElement;
    expect((list.textContent ?? '').replace(/\s+/g, ' ')).toMatchSnapshot();
  });

  it('marks all as read', async () => {
    render(<NotificationCenter />);
    await waitFor(() => expect(bell().textContent).toBe('3'));
    await openList();
    fireEvent.click(screen.getByText('common:markAllRead'));
    await waitFor(() => expect(bell().textContent).toBe(''));
    expect(h.apiRequest).toHaveBeenCalledWith('/notifications/read-all', { method: 'PATCH', requiresAuth: true });
  });

  it('marks an unread one as read and opens where it leads', async () => {
    render(<NotificationCenter />);
    await waitFor(() => expect(bell().textContent).toBe('3'));
    await openList();
    fireEvent.click(screen.getByText('Price drop'));
    expect(h.apiRequest).toHaveBeenCalledWith('/notifications/n1/read', { method: 'PATCH', requiresAuth: true });
    expect(h.navigate).toHaveBeenCalledWith('/property/p1', { direction: 'up' });
    await waitFor(() => expect(bell().getAttribute('aria-expanded')).toBe('false'));
    expect(bell().textContent).toBe('2');
  });

  it('closes on Escape', async () => {
    render(<NotificationCenter />);
    await openList();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(bell().getAttribute('aria-expanded')).toBe('false');
  });

  it('adds a notification pushed over the socket', async () => {
    render(<NotificationCenter />);
    await waitFor(() => expect(bell().textContent).toBe('3'));
    await openList();
    act(() => h.socketHandlers.forEach(fn => fn({ _id: 'n3', type: 'system', title: 'Pushed', message: 'Live', isRead: false, createdAt: minutesAgo(0) })));
    expect(bell().textContent).toBe('4');
    expect(screen.getByText('Pushed')).toBeTruthy();
    act(() => h.socketHandlers.forEach(fn => fn({ _id: 'n3', type: 'system', title: 'Pushed', message: 'Live', isRead: false, createdAt: minutesAgo(0) })));
    expect(screen.getAllByText('Pushed')).toHaveLength(1);
  });

  it('refreshes the account once when the listing limit was raised', async () => {
    recent = [{ _id: 'lim', type: 'listing_limit_increased', title: 't', message: 'm', isRead: false, createdAt: minutesAgo(1) }];
    render(<NotificationCenter />);
    await waitFor(() => expect(h.apiRequest).toHaveBeenCalledWith('/notifications/lim/read', { method: 'PATCH', requiresAuth: true }));
    expect(h.checkAuthStatus).toHaveBeenCalledTimes(1);
  });
});
