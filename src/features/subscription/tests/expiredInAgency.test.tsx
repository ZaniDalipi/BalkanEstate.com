/** Case 10: an agent's Pro ended, a seat was free. The window says that they stay in the agency. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { member, own, planWith, shared } from '@/src/features/my-plan/tests/plans';

const getMyPlan = vi.hoisted(() => vi.fn());
vi.mock('@/src/features/my-plan/data/myPlanApi', async (original) => ({ ...(await original<object>()), getMyPlan }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, text?: string | Record<string, unknown>) => (typeof text === 'string' ? text
      : String(text?.defaultValue ?? key).replace(/{{(\w+)}}/g, (_, name: string) => String(text?.[name]))),
    i18n: { language: 'en' },
  }),
}));

const { default: ExpiredDialog } = await import('../presentation/expiry/ExpiredDialog');

const show = (memberId?: string) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ExpiredDialog
      expiryInfo={{ hasSubscription: true, isExpired: true, isExpiringSoon: false, productId: 'pro_monthly', expirationDate: '2026-12-30T18:04:00Z' } as never}
      expiryStr="December 30" memberId={memberId} isFinalPhase={false} loadingProduct={false} onDismiss={vi.fn()} onDismissFinal={vi.fn()} onReactivate={vi.fn()}
    />
  </QueryClientProvider>,
);

describe('the plan of an agent in an agency has expired', () => {
  beforeEach(() => { getMyPlan.mockReset(); });

  it('says that they stay on a seat, and what they can still post', async () => {
    getMyPlan.mockResolvedValue(planWith({ own: own('online', 3, 1), agency: shared(5000, 3) }, { membership: member('seat') }));
    show('u1');
    expect(await screen.findByText('You are in Adria Homes on one of its seats')).toBeTruthy();
    expect(screen.getByText(/As a private seller you can have 3 listings online/)).toBeTruthy();
  });

  it('warns when no seat was free', async () => {
    getMyPlan.mockResolvedValue(planWith({ own: own('online', 3, 1), agency: shared(5000, 3) }, { membership: member('waiting', { daysLeft: 7, leaveBy: '2027-01-06T12:00:00Z' }) }));
    show('u1');
    expect(await screen.findByText('Get Pro to stay in Adria Homes')).toBeTruthy();
  });

  it('says nothing about an agency to anybody else', () => {
    show();
    expect(getMyPlan).not.toHaveBeenCalled();
    expect(screen.getByText('Your Subscription Has Expired')).toBeTruthy();
  });
});
