/**
 * Characterization of the app-wide auth and account actions (`AppProvider`)
 * as they behave before the B8g move off `services/apiService`: the requests
 * each sends, the state it leaves behind and where it goes next. The network
 * is stubbed at `fetch` and payload encryption is a pass-through, so the tests
 * hold whichever HTTP client sends the requests.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const h = vi.hoisted(() => ({
  navigate: vi.fn(),
  returnAfterSignIn: vi.fn(),
  socket: { connect: vi.fn(), disconnect: vi.fn(), onAnyMessage: vi.fn(() => () => undefined), onUserUpdate: vi.fn(() => () => undefined) },
  notifications: { initialize: vi.fn(), showNotification: vi.fn() },
}));

vi.mock('@/src/infrastructure/api/payloadEncryption', () => ({
  encryptSensitiveFields: async (body: unknown) => body,
  generateResponseKey: async () => null,
  decryptResponse: async (body: unknown) => body,
  invalidatePublicKey: () => undefined,
  isEncryptedPayload: () => false,
}));
vi.mock('@/src/infrastructure/realtime/socketService', () => ({ socketService: h.socket }));
vi.mock('@/src/features/notifications', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/notifications')>()),
  notificationService: h.notifications,
}));
vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: h.navigate,
}));
vi.mock('@/src/app/router/returnAfterSignIn', () => ({ returnAfterSignIn: h.returnAfterSignIn }));

import { AppProvider, useAppContext } from '@/src/app/providers/AppContext';
import { queryClient } from '@/src/app/config/queryClient';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import type { User } from '@/src/shared/types/models';
// The conversations moved from AppContext into the messaging feature (same requests).
import { loadListings, loadedListingsNow, resetLoadedListings } from '@/src/features/properties';
import { conversationActions, conversationsNow, openConversation, postMessage, removeConversation, resetConversations } from '@/src/features/messaging';
// The session moved from AppContext's reducer into the auth feature's store: each test starts signed out,
// as a fresh AppProvider used to.
import { resetSession } from '@/src/features/auth';

type Call = { method: string; path: string; body?: unknown };
let calls: Call[];
let routes: Record<string, (body: unknown) => Response>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const user = (over: Record<string, unknown> = {}) => ({
  id: 'u1', name: 'Ana', email: 'ana@example.com', role: 'buyer', isEmailVerified: true, ...over,
}) as unknown as User;

/** The three reads behind "my data": favourites, saved searches, conversations. */
const myDataRoutes = {
  'GET /favorites': () => json({ favorites: [] }),
  'GET /saved-searches': () => json({ savedSearches: [] }),
  'GET /conversations': () => json({
    conversations: [{ id: 'c1', propertyId: 'p1', buyerId: 'u1', sellerId: 's1', participants: ['u1', 's1'], createdAt: '2026-01-01T00:00:00Z' }],
  }),
};

const api = () => calls.filter((c) => !c.path.startsWith('/health') && !c.path.startsWith('/auth/encryption-key'));
const paths = () => api().map((c) => `${c.method} ${c.path}`);

const wrapper = ({ children }: { children: React.ReactNode }) => <AppProvider>{children}</AppProvider>;
const renderApp = () => renderHook(() => useAppContext(), { wrapper });

beforeEach(() => {
  vi.clearAllMocks();
  calls = [];
  routes = { ...myDataRoutes };
  queryClient.clear();
  resetConversations();
  resetLoadedListings();
  tokenService.clearTokens();
  resetSession();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '') + url.search;
    const method = (init?.method || 'GET').toUpperCase();
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, body });
    const route = routes[`${method} ${path}`] || routes[`${method} ${url.pathname.replace(/^\/api/, '')}`];
    return route ? route(body) : json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  tokenService.clearTokens();
});

describe('AppProvider: sign-in (characterization)', () => {
  it('signs in with an email, loads the user\'s data and connects the socket', async () => {
    routes['POST /auth/login'] = () => json({ user: user(), accessToken: 'at-1' });
    const { result } = renderApp();
    await act(async () => { await result.current.login('ana@example.com', 'pw-123456'); });

    expect(api()[0]).toEqual({ method: 'POST', path: '/auth/login', body: { email: 'ana@example.com', password: 'pw-123456' } });
    expect(paths()).toEqual(expect.arrayContaining(['GET /favorites', 'GET /saved-searches', 'GET /conversations']));
    expect(result.current.state.isAuthenticated).toBe(true);
    expect(result.current.state.currentUser).toMatchObject({ id: 'u1' });
    expect(conversationsNow().conversations.map((c) => c.id)).toEqual(['c1']);
    expect(tokenService.getAccessToken()).toBe('at-1');
    expect(sessionStorage.setItem).toHaveBeenCalledWith('balkanestate_just_authed', 'true');
    expect(h.socket.connect).toHaveBeenCalledWith('at-1', 'u1');
    expect(h.notifications.initialize).toHaveBeenCalled();
    expect(h.returnAfterSignIn).toHaveBeenCalled();
  });

  it('sends a phone number as `phone`', async () => {
    routes['POST /auth/login'] = () => json({ user: user(), token: 'old-format' });
    const { result } = renderApp();
    await act(async () => { await result.current.login('+38344123456', 'pw-123456'); });
    expect(api()[0].body).toEqual({ phone: '+38344123456', password: 'pw-123456' });
    expect(tokenService.getAccessToken()).toBe('old-format');
  });

  it('stops at email verification for an unverified account', async () => {
    routes['POST /auth/login'] = () => json({ user: user({ isEmailVerified: false }), accessToken: 'at-1' });
    const { result } = renderApp();
    await act(async () => { await result.current.login('ana@example.com', 'pw-123456'); });
    expect(result.current.state.pendingEmailVerification).toBe('ana@example.com');
    expect(h.returnAfterSignIn).not.toHaveBeenCalled();
    expect(h.navigate).not.toHaveBeenCalled();
  });

  it('goes to the pending page instead of back', async () => {
    routes['POST /auth/login'] = () => json({ user: user(), accessToken: 'at-1' });
    const { result } = renderApp();
    act(() => { result.current.dispatch({ type: 'SET_PENDING_REDIRECT', payload: 'create-listing' }); });
    await act(async () => { await result.current.login('ana@example.com', 'pw-123456'); });
    expect(h.navigate).toHaveBeenCalledTimes(1);
    expect(result.current.state.pendingRedirect).toBeNull();
    expect(h.returnAfterSignIn).not.toHaveBeenCalled();
  });

  it('rejects with the server\'s message and stays signed out', async () => {
    routes['POST /auth/login'] = () => json({ message: 'Invalid credentials' }, 401);
    const { result } = renderApp();
    let error: unknown;
    await act(async () => {
      try { await result.current.login('ana@example.com', 'wrong'); } catch (e) { error = e; }
    });
    expect((error as Error).message).toBe('Invalid credentials');
    expect(result.current.state.isAuthenticated).toBe(false);
  });
});

describe('AppProvider: sign-up (characterization)', () => {
  it('fills the defaults: name from the email, empty phone, buyer', async () => {
    routes['POST /auth/signup'] = () => json({ user: user(), accessToken: 'at-2' });
    const { result } = renderApp();
    await act(async () => { await result.current.signup('ana@example.com', 'pw-123456'); });
    expect(api()[0]).toMatchObject({
      method: 'POST', path: '/auth/signup',
      body: { email: 'ana@example.com', password: 'pw-123456', name: 'ana', phone: '', role: 'buyer' },
    });
    // A new account has no data yet: nothing else is read.
    expect(paths()).toEqual(['POST /auth/signup']);
    expect(result.current.state.isAuthenticated).toBe(true);
    expect(conversationsNow().conversations).toEqual([]);
    expect(h.socket.connect).toHaveBeenCalledWith('at-2', 'u1');
    expect(h.returnAfterSignIn).toHaveBeenCalled();
  });

  it('passes the chosen role, name, phone, licence and invitation code', async () => {
    routes['POST /auth/signup'] = () => json({ user: user({ isEmailVerified: false }), accessToken: 'at-2' });
    const { result } = renderApp();
    await act(async () => {
      await result.current.signup('ana@example.com', 'pw-123456', {
        name: 'Ana K', phone: '+38344', role: 'agent', licenseNumber: 'L-1', agencyInvitationCode: 'INV',
      });
    });
    expect(api()[0].body).toMatchObject({ name: 'Ana K', phone: '+38344', role: 'agent', licenseNumber: 'L-1', agencyInvitationCode: 'INV' });
    expect(result.current.state.pendingEmailVerification).toBe('ana@example.com');
  });
});

describe('AppProvider: session (characterization)', () => {
  it('restores nothing and sends nothing without a token or session hint', async () => {
    const { result } = renderApp();
    await act(async () => { await result.current.checkAuthStatus(); });
    expect(api()).toEqual([]);
    expect(result.current.state.isAuthenticated).toBe(false);
  });

  it('restores the signed-in user from /auth/me with a token', async () => {
    tokenService.setAccessToken('at-3');
    routes['GET /auth/me'] = () => json({ user: user() });
    const { result } = renderApp();
    await act(async () => { await result.current.checkAuthStatus(); });
    expect(paths()[0]).toBe('GET /auth/me');
    expect(paths()).toEqual(expect.arrayContaining(['GET /favorites', 'GET /saved-searches', 'GET /conversations']));
    expect(result.current.state.isAuthenticated).toBe(true);
    expect(h.socket.connect).toHaveBeenCalledWith('at-3', 'u1');
  });

  it('signs out and drops the token when /auth/me fails', async () => {
    tokenService.setAccessToken('at-3');
    routes['GET /auth/me'] = () => json({ message: 'Server error' }, 500);
    const { result } = renderApp();
    await act(async () => { await result.current.checkAuthStatus(); });
    expect(result.current.state.isAuthenticated).toBe(false);
    expect(tokenService.getAccessToken()).toBeNull();
    expect(paths()).not.toContain('GET /favorites');
  });

  it('signs out on the server, disconnects and clears the token', async () => {
    tokenService.setAccessToken('at-4');
    routes['POST /auth/logout'] = () => json({});
    const { result } = renderApp();
    act(() => { result.current.dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user: user() } }); });
    act(() => conversationActions.setAll([{ id: 'c1' } as never]));
    await act(async () => { await result.current.logout(); });
    expect(paths()).toEqual(['POST /auth/logout']);
    expect(conversationsNow().conversations).toEqual([]);
    expect(h.socket.disconnect).toHaveBeenCalled();
    expect(result.current.state.isAuthenticated).toBe(false);
    expect(result.current.state.currentUser).toBeNull();
    expect(tokenService.getAccessToken()).toBeNull();
  });

  it('still signs out locally when the server call fails', async () => {
    tokenService.setAccessToken('at-4');
    routes['POST /auth/logout'] = () => json({ message: 'down' }, 500);
    const { result } = renderApp();
    await act(async () => { await result.current.logout(); });
    expect(result.current.state.isAuthenticated).toBe(false);
    expect(tokenService.getAccessToken()).toBeNull();
  });

  it('signs out of every device', async () => {
    tokenService.setAccessToken('at-4');
    const { result } = renderApp();
    await act(async () => { await result.current.logoutAllDevices(); });
    expect(paths()).toEqual(['POST /auth/logout-all']);
    expect(h.socket.disconnect).toHaveBeenCalled();
    expect(tokenService.getAccessToken()).toBeNull();
  });
});

describe('AppProvider: passwords and social sign-in (characterization)', () => {
  it('asks for a reset email', async () => {
    const { result } = renderApp();
    await act(async () => { await result.current.requestPasswordReset('ana@example.com'); });
    expect(api()).toEqual([{ method: 'POST', path: '/auth/forgot-password', body: { email: 'ana@example.com' } }]);
  });

  it('resets the password, signs in with the new token and loads the user\'s data', async () => {
    routes['POST /auth/reset-password'] = () => json({ user: user(), accessToken: 'at-5' });
    const { result } = renderApp();
    await act(async () => { await result.current.resetPassword('tok', 'new-pw-123'); });
    expect(api()[0]).toEqual({ method: 'POST', path: '/auth/reset-password', body: { token: 'tok', newPassword: 'new-pw-123' } });
    expect(paths()).toEqual(expect.arrayContaining(['GET /favorites', 'GET /saved-searches', 'GET /conversations']));
    expect(result.current.state.isAuthenticated).toBe(true);
    expect(tokenService.getAccessToken()).toBe('at-5');
  });

  it('finishes a social sign-in from the callback token', async () => {
    routes['GET /auth/me'] = () => json({ user: user() });
    const { result } = renderApp();
    await act(async () => { await result.current.handleOAuthCallback('oauth-at'); });
    expect(paths()[0]).toBe('GET /auth/me');
    expect(result.current.state.isAuthenticated).toBe(true);
    expect(h.socket.connect).toHaveBeenCalledWith('oauth-at', 'u1');
    expect(h.returnAfterSignIn).toHaveBeenCalled();
  });

  it('drops a social sign-in whose user cannot be read', async () => {
    routes['GET /auth/me'] = () => json({ message: 'no' }, 500);
    const { result } = renderApp();
    await act(async () => { await result.current.handleOAuthCallback('oauth-at'); });
    expect(result.current.state.isAuthenticated).toBe(false);
    expect(tokenService.getAccessToken()).toBeNull();
    expect(sessionStorage.removeItem).toHaveBeenCalledWith('balkanestate_just_authed');
    expect(h.returnAfterSignIn).not.toHaveBeenCalled();
  });
});

describe('AppProvider: profile and conversations (characterization)', () => {
  beforeEach(() => tokenService.setAccessToken('at-6'));

  it('saves the profile with PUT /auth/profile and keeps the answer', async () => {
    routes['PUT /auth/profile'] = (body) => json({ user: { ...user(), ...(body as object) } });
    const { result } = renderApp();
    act(() => { result.current.dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user: user() } }); });
    await act(async () => { await result.current.updateUser({ name: 'Ana Kovač' }); });
    expect(api()).toEqual([{ method: 'PUT', path: '/auth/profile', body: { name: 'Ana Kovač' } }]);
    expect(result.current.state.currentUser?.name).toBe('Ana Kovač');
  });

  it('opens a conversation about a listing and adds it to the list', async () => {
    routes['POST /conversations'] = () => json({ conversation: { id: 'c9', propertyId: 'p9', buyerId: 'u1', sellerId: 's9', participants: ['u1', 's9'], createdAt: '2026-01-01T00:00:00Z' } });
    renderApp();
    let conversationId = '';
    await act(async () => { conversationId = (await openConversation('p9')).id; });
    expect(api()).toEqual([{ method: 'POST', path: '/conversations', body: { propertyId: 'p9' } }]);
    expect(conversationId).toBe('c9');
    expect(conversationsNow().conversations.map((c) => c.id)).toContain('c9');
  });

  it('opens a conversation with a seller directly', async () => {
    routes['POST /conversations'] = () => json({ conversation: { id: 'c8', buyerId: 'u1', sellerId: 's8', participants: ['u1', 's8'], createdAt: '2026-01-01T00:00:00Z' } });
    renderApp();
    await act(async () => { await openConversation({ sellerId: 's8' }); });
    expect(api()[0].body).toEqual({ sellerId: 's8' });
  });

  it('deletes a conversation and drops it from the list', async () => {
    routes['POST /conversations'] = () => json({ conversation: { id: 'c7', buyerId: 'u1', sellerId: 's7', participants: ['u1', 's7'], createdAt: '2026-01-01T00:00:00Z' } });
    renderApp();
    await act(async () => { await openConversation({ sellerId: 's7' }); });
    await act(async () => { await removeConversation('c7'); });
    expect(api()[1]).toMatchObject({ method: 'DELETE', path: '/conversations/c7' });
    expect(conversationsNow().conversations.map((c) => c.id)).not.toContain('c7');
  });

  it('sends a message\'s text and image only', async () => {
    routes['POST /conversations/c1/messages'] = () => json({ message: { id: 'm1', senderId: 'u1', text: 'Hi', createdAt: '2026-01-01T00:00:00Z' } });
    renderApp();
    await act(async () => {
      await postMessage('c1', { id: 'tmp', senderId: 'u1', text: 'Hi', imageUrl: 'https://x/y.jpg', timestamp: 1, isRead: false } as never);
    });
    expect(api()).toEqual([{ method: 'POST', path: '/conversations/c1/messages', body: { text: 'Hi', imageUrl: 'https://x/y.jpg' } }]);
  });
});

describe('AppProvider: listings (characterization)', () => {
  beforeEach(() => tokenService.setAccessToken('at-7'));

  const record = { _id: 'p1', title: 'Flat', price: 100000, city: 'Tirana', country: 'Albania', address: 'Rr. 1', status: 'active', propertyType: 'apartment', beds: 2, baths: 1, sqft: 70, images: [], lat: 41.3, lng: 19.8, sellerId: 'u1' };

  it('creates a listing with POST /properties and merges the new counts into the subscription', async () => {
    routes['POST /properties'] = () => json({ property: record, updatedSubscription: { listingsUsed: 3 } });
    const { result } = renderApp();
    act(() => { result.current.dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user: user({ subscription: { plan: 'pro' } }) } }); });
    let created: { id: string } | undefined;
    await act(async () => { created = await result.current.createListing({ id: '', title: 'Flat', price: 100000 } as never); });
    expect(api()[0]).toMatchObject({ method: 'POST', path: '/properties' });
    expect(api()[0].body).toMatchObject({ title: 'Flat', price: 100000 });
    expect(created?.id).toBe('p1');
    expect(loadedListingsNow().properties.map((p) => p.id)).toEqual(['p1']);
    expect(result.current.state.currentUser?.subscription).toMatchObject({ plan: 'pro', listingsUsed: 3 });
  });

  it('updates a listing with PUT /properties/:id', async () => {
    routes['PUT /properties/p1'] = () => json({ property: { ...record, title: 'Bright flat' } });
    const { result } = renderApp();
    let updated: { title?: string } | undefined;
    await act(async () => { updated = await result.current.updateListing({ id: 'p1', title: 'Bright flat', price: 100000 } as never); });
    expect(api()[0]).toMatchObject({ method: 'PUT', path: '/properties/p1' });
    expect(updated?.title).toBe('Bright flat');
  });

  it('loads up to 3000 listings for the given filters', async () => {
    routes['GET /properties'] = () => json({ properties: [record], pagination: {} });
    renderApp();
    await act(async () => {
      // Loading moved from AppContext into the properties feature (same request).
      await loadListings({ query: 'Tirana', minPrice: null, maxPrice: 200000, beds: null, baths: null, livingRooms: null, minSqft: null, maxSqft: null, sortBy: 'newest', sellerType: 'any', propertyType: 'apartment', listingType: 'any' } as never);
    });
    await waitFor(() => expect(loadedListingsNow().properties.map((p) => p.id)).toEqual(['p1']));
    expect(paths()[0]).toBe('GET /properties?limit=3000&query=Tirana&maxPrice=200000&sortBy=newest&propertyType=apartment');
  });
});
