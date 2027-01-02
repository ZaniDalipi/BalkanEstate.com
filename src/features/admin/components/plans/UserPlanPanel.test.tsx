import { fromISODate } from '@/src/shared/utils/dmyDate';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserPlanPanel } from './UserPlanPanel';
import { useUserPlanForm, type PlanFormUser } from '../../hooks/useUserPlanForm';
import { useUserManager, type User } from '../useUserManager';
import { usualExpiry } from './planForm';

vi.mock('react-i18next', async () => (await import('@/src/features/developments/components/public/explorer/__tests__/i18nMock')).default);

const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', () => ({ apiRequest }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: vi.fn() }) }));

const products = [
  { productId: 'pro_monthly', name: 'Pro Monthly', type: 'subscription', tier: 'pro', billingPeriod: 'monthly', isActive: true },
  { productId: 'agency_yearly', name: 'Enterprise', type: 'subscription', tier: 'agency', billingPeriod: 'yearly', isActive: true },
];
let refusal: string | null = null;
const changes = () => apiRequest.mock.calls.filter(([, options]) => options?.method);

beforeEach(() => {
  refusal = null;
  apiRequest.mockReset().mockImplementation(async (url: string, options?: { method?: string; body?: { isSubscribed?: boolean } }) => {
    if (url.startsWith('/products')) return { products };
    if (!options?.method) return { users: [], pagination: {} };
    if (refusal && url.includes('/subscriptions/')) throw new Error(refusal);
    return { success: true, plan: { tier: 'agency_owner' } };
  });
});

const free: PlanFormUser = { _id: 'u1', isSubscribed: false };
const Panel: React.FC<{ user: PlanFormUser }> = ({ user }) => <UserPlanPanel form={useUserPlanForm(user)} />;
const wrapper = ({ children }: { children: React.ReactNode }) => {
  const [client] = React.useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
const choose = async (plan: string) => fireEvent.change(await screen.findByLabelText('Plan'), { target: { value: plan } });

describe('giving a user a plan', () => {
  it('fills in the usual length and shows the plan as active', async () => {
    render(<Panel user={free} />, { wrapper });
    await choose('agency_yearly');
    expect(screen.getByLabelText('Expiration Date')).toHaveValue(fromISODate(usualExpiry('yearly')));
    fireEvent.click(screen.getByRole('button', { name: 'Activate Subscription' }));
    expect(await screen.findByRole('status')).toHaveTextContent('active on the user’s account');
    expect(changes()).toEqual([['/admin/subscriptions/manage/u1', expect.objectContaining({
      method: 'PATCH', body: expect.objectContaining({ isSubscribed: true, subscriptionPlan: 'agency_yearly' }),
    })]]);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('says next to the fields what is missing, and sends nothing', async () => {
    render(<Panel user={free} />, { wrapper });
    await screen.findByLabelText('Plan');
    fireEvent.click(screen.getByRole('button', { name: 'Activate Subscription' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a plan.');
    expect(screen.getByLabelText('Plan')).toBeInvalid();
    expect(changes()).toHaveLength(0);
  });

  it('shows the server\'s reason and leaves the plan off', async () => {
    refusal = 'This plan is only for members of an agency.';
    render(<Panel user={free} />, { wrapper });
    await choose('pro_monthly');
    fireEvent.click(screen.getByRole('button', { name: 'Activate Subscription' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(refusal);
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('does not call a plan active that the account only names', async () => {
    const until = new Date(Date.now() + 9e9).toISOString();
    render(<Panel user={{ _id: 'u2', isSubscribed: true, subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: until, subscription: { tier: 'free' } }} />, { wrapper });
    expect(await screen.findByText('Not switched on')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Activate Subscription' }));
    expect(await screen.findByText('Active')).toBeInTheDocument();
  });

  it('ends the plan', async () => {
    const until = new Date(Date.now() + 9e9).toISOString();
    render(<Panel user={{ _id: 'u3', isSubscribed: true, subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: until, subscription: { tier: 'pro' } }} />, { wrapper });
    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    expect(await screen.findByText('Inactive')).toBeInTheDocument();
    expect(changes()[0][1].body.isSubscribed).toBe(false);
  });
});

describe('"Save changes" in the user editor', () => {
  const person: User = { _id: 'u1', name: 'A', email: 'a@example.test', role: 'agent', isSubscribed: false, createdAt: '' };
  const submit = { preventDefault: () => undefined } as React.FormEvent;
  const editing = () => {
    const hook = renderHook(() => useUserManager(), { wrapper });
    act(() => hook.result.current.handleEditUser(person));
    return hook.result;
  };

  it('also saves a plan that was chosen but not activated', async () => {
    const manager = editing();
    act(() => manager.current.planForm.edit({ plan: 'pro_monthly', expires: usualExpiry('monthly') }));
    await act(async () => { await manager.current.handleUpdateUser(submit); });
    await waitFor(() => expect(manager.current.isEditModalOpen).toBe(false));
    expect(changes().map(([url]) => url)).toEqual(['/admin/subscriptions/manage/u1', '/admin/users/u1']);
  });

  it('keeps the dialog open when the plan is refused', async () => {
    const manager = editing();
    act(() => manager.current.planForm.edit({ plan: 'pro_monthly' }));
    await act(async () => { await manager.current.handleUpdateUser(submit); });
    expect(manager.current.isEditModalOpen).toBe(true);
    expect(manager.current.planForm.result).toEqual({ ok: false, problem: 'noExpiry' });
    expect(changes()).toHaveLength(0);
  });

  it('leaves the plan alone when it was not touched', async () => {
    const manager = editing();
    await act(async () => { await manager.current.handleUpdateUser(submit); });
    await waitFor(() => expect(changes().map(([url]) => url)).toEqual(['/admin/users/u1']));
  });
});
