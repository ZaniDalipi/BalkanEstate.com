import { renderHook } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAccountBoundary } from '../presentation/hooks/useAccountBoundary';

const SEARCHES = 'balkanestate:recent-searches';
const LANGUAGE = 'balkanestate_language';

const start = (accountId: string | null) => {
  const queryClient = new QueryClient();
  const seed = () => {
    queryClient.setQueryData(['conversations'], ['private message']);
    window.localStorage.setItem(SEARCHES, '[{"text":"Skopje"}]');
    window.localStorage.setItem(LANGUAGE, 'mk');
  };
  const hook = renderHook(({ id, expired }) => useAccountBoundary(id, expired, queryClient), {
    initialProps: { id: accountId, expired: false },
  });
  return {
    seed,
    now: (id: string | null, expired = false) => hook.rerender({ id, expired }),
    left: () => ({ answers: queryClient.getQueryData(['conversations']), searches: window.localStorage.getItem(SEARCHES) }),
  };
};

describe('useAccountBoundary', () => {
  beforeEach(() => {
    // The shared setup stubs localStorage with functions that keep nothing.
    const kept = new Map<string, string>();
    vi.mocked(window.localStorage.getItem).mockImplementation((key) => kept.get(key) ?? null);
    vi.mocked(window.localStorage.setItem).mockImplementation((key, value) => { kept.set(key, value); });
    vi.mocked(window.localStorage.removeItem).mockImplementation((key) => { kept.delete(key); });
  });

  it('leaves nothing personal behind after signing out, but keeps settings', () => {
    const page = start('alice');
    page.seed();
    page.now(null);
    expect(page.left()).toEqual({ answers: undefined, searches: null });
    expect(window.localStorage.getItem(LANGUAGE)).toBe('mk');
  });

  it('keeps what a visitor did when they sign in', () => {
    const page = start(null);
    page.seed();
    page.now('alice');
    expect(page.left().searches).not.toBeNull();
  });

  it('forgets the answers when a session expires, and keeps the device for the same person', () => {
    const page = start('alice');
    page.seed();
    page.now(null, true);
    expect(page.left().answers).toBeUndefined();
    page.now('alice');
    expect(page.left().searches).not.toBeNull();
  });

  it('wipes everything when somebody else signs in after an expired session', () => {
    const page = start('alice');
    page.seed();
    page.now(null, true);
    page.seed();
    page.now('bob');
    expect(page.left()).toEqual({ answers: undefined, searches: null });
  });

  it('notices another account after the page was loaded again', () => {
    start('alice');
    const later = start(null);
    later.seed();
    later.now('bob');
    expect(later.left()).toEqual({ answers: undefined, searches: null });
  });
});
