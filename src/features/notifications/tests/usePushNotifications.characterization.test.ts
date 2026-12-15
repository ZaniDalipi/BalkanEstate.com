/**
 * Characterization tests for the Web Push hook, written before the P3-B4 split
 * and kept unchanged after it: feature detection, the VAPID check, the
 * requests subscribe/unsubscribe send, and the error messages shown.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { usePushNotifications } from '../presentation/hooks/usePushNotifications';

const h = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/infrastructure/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/infrastructure/api')>()),
  apiRequest: h.apiRequest,
}));

const KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
let existing: { endpoint: string; unsubscribe: ReturnType<typeof vi.fn> } | null = null;
let vapid: string | undefined = KEY;
const created = {
  endpoint: 'https://push.test/abc',
  toJSON: () => ({ endpoint: 'https://push.test/abc', keys: { p256dh: 'p', auth: 'a' } }),
  unsubscribe: vi.fn(async () => true),
};
const pushManager = {
  getSubscription: vi.fn(async () => existing),
  subscribe: vi.fn(async (_options: PushSubscriptionOptionsInit) => created),
};
let permissionAnswer: NotificationPermission = 'granted';

beforeEach(() => {
  existing = null;
  vapid = KEY;
  permissionAnswer = 'granted';
  created.unsubscribe.mockClear();
  pushManager.subscribe.mockClear();
  h.apiRequest.mockReset().mockImplementation(async (endpoint: string) => {
    if (endpoint === '/push/vapid-public-key') return { publicKey: vapid };
    return {};
  });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve({ pushManager }) } });
  vi.stubGlobal('PushManager', function PushManager() {});
  vi.stubGlobal('Notification', { permission: 'default', requestPermission: vi.fn(async () => permissionAnswer) });
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete (navigator as { serviceWorker?: unknown }).serviceWorker;
});

const mount = async () => {
  const hook = renderHook(() => usePushNotifications());
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
};

describe('usePushNotifications', () => {
  it('is unsupported without a service worker', async () => {
    delete (navigator as { serviceWorker?: unknown }).serviceWorker;
    const { result } = await mount();
    expect(result.current).toMatchObject({ isSupported: false, permission: 'unsupported', isSubscribed: false, error: null });
    expect(h.apiRequest).not.toHaveBeenCalled();
  });

  it('is unsupported when the server has no VAPID key', async () => {
    vapid = undefined;
    const { result } = await mount();
    expect(result.current).toMatchObject({ isSupported: false, permission: 'unsupported' });
  });

  it('reads the permission and an existing subscription', async () => {
    existing = { endpoint: 'https://push.test/old', unsubscribe: vi.fn(async () => true) };
    const { result } = await mount();
    expect(result.current).toMatchObject({ isSupported: true, permission: 'default', isSubscribed: true, error: null });
  });

  it('subscribes and registers the subscription with the server', async () => {
    const { result } = await mount();
    let ok = false;
    await act(async () => { ok = await result.current.subscribe(); });
    expect(ok).toBe(true);
    expect(pushManager.subscribe.mock.calls[0][0]).toMatchObject({ userVisibleOnly: true });
    expect((pushManager.subscribe.mock.calls[0][0] as { applicationServerKey: Uint8Array }).applicationServerKey).toHaveLength(65);
    expect(h.apiRequest).toHaveBeenCalledWith('/push/subscribe', {
      method: 'POST',
      body: { subscription: { endpoint: 'https://push.test/abc', keys: { p256dh: 'p', auth: 'a' } } },
      requiresAuth: true,
    });
    expect(result.current).toMatchObject({ isSupported: true, permission: 'granted', isSubscribed: true, error: null });
  });

  it('stops when the visitor declines', async () => {
    permissionAnswer = 'denied';
    const { result } = await mount();
    let ok = true;
    await act(async () => { ok = await result.current.subscribe(); });
    expect(ok).toBe(false);
    expect(result.current).toMatchObject({ permission: 'denied', error: 'Notifications disabled by user', isLoading: false });
    expect(pushManager.subscribe).not.toHaveBeenCalled();
  });

  it('removes the browser subscription when the server rejects it', async () => {
    const { result } = await mount();
    h.apiRequest.mockImplementation(async (endpoint: string) => {
      if (endpoint === '/push/subscribe') throw new Error('nope');
      return { publicKey: KEY };
    });
    await act(async () => { await result.current.subscribe(); });
    expect(created.unsubscribe).toHaveBeenCalled();
    expect(result.current.error).toBe('Failed to register subscription with server: nope');
    expect(result.current.isSubscribed).toBe(false);
  });

  it('unsubscribes on the server and in the browser', async () => {
    const old = { endpoint: 'https://push.test/old', unsubscribe: vi.fn(async () => true) };
    existing = old;
    const { result } = await mount();
    let ok = false;
    await act(async () => { ok = await result.current.unsubscribe(); });
    expect(ok).toBe(true);
    expect(h.apiRequest).toHaveBeenCalledWith('/push/unsubscribe', { method: 'POST', body: { endpoint: 'https://push.test/old' }, requiresAuth: true });
    expect(old.unsubscribe).toHaveBeenCalled();
    expect(result.current.isSubscribed).toBe(false);
  });

  it('treats unsubscribing without a subscription as done', async () => {
    const { result } = await mount();
    let ok = false;
    await act(async () => { ok = await result.current.unsubscribe(); });
    expect(ok).toBe(true);
    expect(h.apiRequest).not.toHaveBeenCalledWith('/push/unsubscribe', expect.anything());
  });
});
