/** Marking a listing rented or available on its own page: nothing changes before the server agreed, and a refusal is explained. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { paths } from '@/src/app/router/paths';

vi.unmock('react-i18next');
const { navigate, alerts, api, dispatch, fetchProperties } = vi.hoisted(() => ({
  navigate: vi.fn(), dispatch: vi.fn(), fetchProperties: vi.fn(),
  alerts: { showWarning: vi.fn(), showSuccess: vi.fn(), showError: vi.fn() },
  api: { markPropertyAsAvailable: vi.fn(), markPropertyAsRented: vi.fn() },
}));
vi.mock('@/src/app/router/navigation', async (original) => ({ ...(await original<object>()), navigate }));
vi.mock('@/context/AlertContext', () => ({ useAlert: () => alerts }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: { id: 'u' } }, dispatch, fetchProperties }) }));
vi.mock('@/services/apiService', () => api);
const { useRentalStatusChange } = await import('./useRentalStatusChange');

const onChanged = vi.fn();
const use = () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
  return renderHook(() => useRentalStatusChange('listing', onChanged), { wrapper });
};
const markAvailable = async () => {
  const { result } = use();
  let worked: boolean | undefined;
  await act(async () => { worked = await result.current.markAvailable(); });
  expect(result.current.changing).toBeNull();
  return worked;
};

describe('the rental status on the listing page', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => vi.clearAllMocks());

  it('shows the listing as available once the server agreed', async () => {
    api.markPropertyAsAvailable.mockResolvedValueOnce({});
    expect(await markAvailable()).toBe(true);
    expect(onChanged).toHaveBeenCalledWith('active');
    expect(fetchProperties).toHaveBeenCalled();
  });

  it('says that a listing has to go offline first when there is no place, and leads to them', async () => {
    api.markPropertyAsAvailable.mockRejectedValueOnce(Object.assign(new Error('refused'), { statusCode: 403, code: 'FREE_LISTING_LIMIT_REACHED', details: { limit: 3 } }));
    expect(await markAvailable()).toBe(false);
    expect(onChanged).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
    const [title, text, actions] = alerts.showWarning.mock.lastCall!;
    expect(title).toBe('You already have 3 listings online');
    expect(text).toBe('Get Pro to post more, or take one offline first.');
    expect(actions.map(({ label }: { label: string }) => label)).toEqual(['Get Pro', 'Ask for more listings', 'My listings']);
    actions[2].onClick();
    expect(navigate).toHaveBeenCalledWith(paths.account('listings'));
  });

  it("does not offer to post privately when the agency's listings are used up", async () => {
    api.markPropertyAsAvailable.mockRejectedValueOnce({ statusCode: 403, code: 'AGENCY_LISTING_LIMIT_REACHED', details: { limit: 5000 } });
    await markAvailable();
    const [, text, actions] = alerts.showWarning.mock.lastCall!;
    expect(text).not.toMatch(/private/);
    expect(actions.map(({ label }: { label: string }) => label)).toEqual(['My listings']);
  });

  it('gives the reason for any other failure too', async () => {
    api.markPropertyAsRented.mockRejectedValueOnce({ statusCode: 500 });
    const { result } = use();
    await act(async () => { expect(await result.current.markRented({ until: '2027-02-05', tenantName: ' Ana ', notes: '' })).toBe(false); });
    expect(api.markPropertyAsRented).toHaveBeenCalledWith('listing', '2027-02-05', 'Ana', undefined);
    expect(alerts.showError).toHaveBeenCalledWith('Mark as Rented', "The listing wasn't updated. Please try again.", expect.any(Array));
    expect(onChanged).not.toHaveBeenCalled();
  });
});
