import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminLayout from './AdminLayout';

const { app, apiRequest } = vi.hoisted(() => ({ app: { state: { currentUser: null as { role: string; name: string } | null, isAuthenticating: false } }, apiRequest: vi.fn() }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ i18n: { language: 'en' }, t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) }),
}));

const overview = { totalUsers: 12, totalProperties: 1034, totalAgencies: 3, totalAgents: 5, activeDiscountCodes: 0, totalInquiries: 7, newInquiries: 2 };
const show = (role: string) => {
  app.state.currentUser = { role, name: 'Admin' };
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>
    </QueryClientProvider>,
  );
};
const total = (label: string) => screen.getByTitle(label);

describe('the totals at the top of the admin pages', () => {
  beforeEach(() => apiRequest.mockReset());

  it.each(['admin', 'super_admin'])('shows them to an %s', async (role) => {
    let answer: (value: unknown) => void = () => undefined;
    apiRequest.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    show(role);
    expect(total('Users').textContent).toBe('');
    answer({ overview });
    expect(await screen.findByText('12')).toBeInTheDocument();
    expect([total('Users'), total('Properties'), total('Agencies'), total('Inquiries')].map((e) => e.textContent)).toEqual(['12', (1034).toLocaleString(), '3', '7']);
  });

  it('says so when they could not be loaded, instead of showing zeros', async () => {
    apiRequest.mockRejectedValueOnce(new Error('offline'));
    show('super_admin');
    expect(await screen.findByRole('alert')).toHaveTextContent('The totals could not be loaded.');
    apiRequest.mockResolvedValueOnce({ overview });
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByText('12')).toBeInTheDocument();
  });

  it('asks for nothing when the visitor is not an admin', () => {
    show('buyer');
    expect(apiRequest).not.toHaveBeenCalled();
  });
});
