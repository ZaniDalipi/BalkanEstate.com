/** Somebody who has paid for the agency plan makes their agency: they see that it worked and land on its page. */
import { QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const DETAILS = { name: 'Hundred Homes', city: 'Budva', country: 'Montenegro' };
const OWNER = { id: 'u1', subscription: { tier: 'agency_owner' }, subscriptionStatus: 'active' };

// The English texts in the code, with their values filled in
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, text?: string | { defaultValue?: string; [name: string]: unknown }) => {
      const values = typeof text === 'object' ? text : {};
      const english = typeof text === 'string' ? text : text?.defaultValue ?? key;
      return english.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name]));
    },
  }),
}));
const navigate = vi.fn();
const createAgency = vi.fn();
vi.mock('@/src/app/router/navigation', async (original) => ({ ...(await original<object>()), navigate: (...to: unknown[]) => navigate(...to) }));
vi.mock('@/src/features/agencies/api/agencyApi', () => ({ createAgency: (...input: unknown[]) => createAgency(...input) }));
vi.mock('@/src/shared/api/httpClient', async (original) => ({
  ...(await original<object>()),
  apiRequest: async (path: string) => (path === '/auth/me' ? { user: OWNER } : { products: [] }),
}));
vi.mock('@/context/AppContext', () => ({
  useAppContext: () => {
    const [state, setState] = useState<Record<string, unknown>>({ currentUser: OWNER, pendingAgencyData: DETAILS });
    const dispatch = ({ type, payload }: { type: string; payload: unknown }) =>
      setState((now) => ({ ...now, [type === 'SET_CURRENT_USER' ? 'currentUser' : 'pendingAgencyData']: payload }));
    return { state, dispatch };
  },
}));

const { default: AgencyPaymentPage } = await import('../components/AgencyPaymentPage');

const create = async () => {
  render(<QueryClientProvider client={createTestQueryClient()}><AgencyPaymentPage /></QueryClientProvider>);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Create My Agency' })); });
};

describe('making the agency', () => {
  beforeEach(() => { vi.useFakeTimers(); navigate.mockReset(); createAgency.mockReset(); });
  afterEach(() => vi.useRealTimers());

  it('says that it worked, then opens the new agency and never the empty form', async () => {
    createAgency.mockResolvedValue({ agency: { slug: 'montenegro/hundred-homes' }, agentCoupons: { generated: true, emailSent: true } });
    await create();
    expect(screen.getByText(/"Hundred Homes" has been created\. We emailed you the codes/)).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();

    await act(async () => { vi.advanceTimersByTime(2500); });
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(String(navigate.mock.calls[0][0])).toContain('hundred-homes');
  });

  it('keeps the details when the server refuses', async () => {
    createAgency.mockRejectedValue(new Error('That name is taken'));
    await create();
    expect(screen.getByText('That name is taken')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create My Agency' })).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });
});
