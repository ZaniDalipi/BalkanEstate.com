import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { announceWait } from '@/src/shared/api/waitAnnouncement';
import TooFastNotice from './TooFastNotice';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (key: string, fallback?: string, values: Record<string, unknown> = {}) =>
      (typeof fallback === 'string' ? fallback : key).replace(/{{(\w+)}}/g, (_, name: string) => String(values[name])),
  }),
}));

const tooMany = { code: 'RATE_LIMITED', details: { retryAfter: 60 } };
const answer = (endpoint: string, method = 'POST', error: { code?: string | null } = tooMany): void => act(() => announceWait(endpoint, method, error));
const timer = (): string | undefined => screen.queryByRole('timer')?.textContent ?? undefined;

describe('Doing something too often', () => {
  beforeEach(() => { vi.useFakeTimers(); render(<TooFastNotice />); });
  afterEach(() => vi.useRealTimers());

  it('says so on any page and counts down', () => {
    expect(timer()).toBeUndefined();
    answer('/saved-searches?x=1');
    expect(screen.getByRole('alert').textContent).toBe('You did this many times in a short while. Please wait 1 min before trying again.');
    expect(timer()).toBe('1:00');
    act(() => { vi.advanceTimersByTime(20_000); });
    expect(timer()).toBe('0:40');
  });

  it('can be closed', async () => {
    answer('/agencies', 'DELETE');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(timer() ?? '0:00').toBe('0:00');
  });

  it('stays away for other errors, for reading, for forms with their own timer and for what the page sends itself', () => {
    answer('/agencies', 'POST', { code: 'FORBIDDEN' });
    answer('/properties', 'GET');
    answer('/auth/login');
    answer('/analytics/track');
    answer('/promo-slots/1/impression');
    expect(timer()).toBeUndefined();
  });
});
