/** The listing form: no place left is said before sending, and when the server refuses, always with a way on. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { member, own, planWith, shared } from './plans';

vi.unmock('react-i18next');
const { apiRequest, navigate, alerts } = vi.hoisted(() => ({ apiRequest: vi.fn(), navigate: vi.fn(), alerts: { showWarning: vi.fn(), showSuccess: vi.fn(), showError: vi.fn() } }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('@/src/app/router/navigation', async (original) => ({ ...(await original<object>()), navigate }));
vi.mock('@/context/AlertContext', () => ({ useAlert: () => alerts }));
const { useListingRefusal } = await import('../index');

const postPrivate = vi.fn();
const use = (userId: string | undefined = 'u') => {
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
  return renderHook(() => useListingRefusal(userId, postPrivate), { wrapper }).result.current;
};
interface Shown { title: string; text: string; actions: { label: string; onClick: () => void }[] }
const shown = (): Shown => { const [title, text, actions] = alerts.showWarning.mock.lastCall ?? []; return { title, text, actions }; };

describe('no place left for a listing', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => vi.clearAllMocks());

  it('goes on when there is a place, or when the plan cannot be read', async () => {
    apiRequest.mockResolvedValueOnce({ data: planWith({ own: own('month', 30, 29), agency: null }) });
    expect(await use().refuseBefore('private_seller')).toBe(false);
    apiRequest.mockRejectedValueOnce(new Error('offline'));
    expect(await use().refuseBefore('private_seller')).toBe(false);
    expect(await use(undefined).refuseBefore('private_seller')).toBe(false);
    expect(alerts.showWarning).not.toHaveBeenCalled();
  });

  it('offers Pro on the free plan, and says that nothing is lost', async () => {
    apiRequest.mockResolvedValueOnce({ data: planWith({ own: own('online', 3, 3), agency: null }) });
    expect(await use().refuseBefore('private_seller')).toBe(true);
    expect(shown().title).toBe('You already have 3 listings online');
    expect(shown().text).toContain('What you entered is kept.');
    shown().actions[0].onClick();
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("offers to post privately when the agency's listings are used up", async () => {
    apiRequest.mockResolvedValueOnce({ data: planWith({ own: own('month', 30, 0), agency: shared(5000, 5000) }, { membership: member('code') }) });
    expect(await use().refuseBefore('agent')).toBe(true);
    expect(shown().actions[0].label).toBe('Post as private seller');
    shown().actions[0].onClick();
    expect(postPrivate).toHaveBeenCalledTimes(1);
  });

  it('shows the refusal of the server, and can ask for more', async () => {
    const { showRefused } = use();
    expect(showRefused(new Error('offline'))).toBe(false);
    expect(showRefused({ code: 'YEARLY_LISTING_LIMIT_REACHED', details: { limit: 500, renewsAt: '2027-01-20T12:00:00.000Z' } })).toBe(true);
    expect(shown().text).toContain('all 500. New ones start on 20 January 2027');
    apiRequest.mockResolvedValueOnce({ data: { name: 'listings', askedAt: '2027-01-02T10:00:00Z' } });
    await act(async () => { shown().actions[0].onClick(); });
    expect(alerts.showSuccess).toHaveBeenCalledWith('Request sent', expect.any(String));
  });
});
