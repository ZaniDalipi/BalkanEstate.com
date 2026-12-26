import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ViewingsTab from '../components/ViewingsTab';

const { apiRequest, live, navigate } = vi.hoisted(() => ({ apiRequest: vi.fn(), navigate: vi.fn(), live: { notify: (_: { type: string }) => undefined as void } }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('@/src/app/router/navigation', () => ({ navigate }));
vi.mock('@/services/socketService', () => ({ socketService: { onNewNotification: (handler: typeof live.notify) => { live.notify = handler; return () => undefined; } } }));
vi.mock('@/components/shared/ViewingRequestsTab', () => ({ default: () => <p>Requests from others</p> }));
vi.mock('react-i18next', async (original) => {
  const text = (key: string, given?: string | { name?: string; defaultValue?: string }) => (typeof given === 'object' ? (given.defaultValue ?? key).replace('{{name}}', given.name ?? '') : given ?? key);
  return { ...(await original<object>()), useTranslation: () => ({ t: text, i18n: { language: 'en' } }) };
});

const viewing = { id: 'v', property: { _id: 'p', title: 'Test flat', city: 'Tirana' }, sellerName: 'Agent Five', date: '2027-01-05T00:00:00.000Z', timeSlot: '10:00', status: 'pending', createdAt: '2026-12-26' };
const show = (canReceive: boolean, at = '/account/viewings') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[at]}><ViewingsTab canReceive={canReceive} /></MemoryRouter>
  </QueryClientProvider>,
);

describe('viewings in the account', () => {
  beforeEach(() => { apiRequest.mockReset(); navigate.mockReset(); });

  it('shows a buyer what they asked for, and the answer as soon as it comes', async () => {
    apiRequest.mockResolvedValue({ viewings: [viewing] });
    show(false);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(await screen.findByText('Test flat')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText(/January 5, 2027/)).toBeInTheDocument();
    apiRequest.mockResolvedValue({ viewings: [{ ...viewing, status: 'confirmed' }] });
    act(() => live.notify({ type: 'viewing_approved' }));
    expect(await screen.findByText('Approved')).toBeInTheDocument();
  });

  it('keeps sent and received apart for somebody with listings', async () => {
    apiRequest.mockResolvedValue({ viewings: [viewing] });
    show(true);
    expect(screen.getByText('Requests from others')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sent by me' }));
    expect(navigate).toHaveBeenCalledWith('/account/viewings?show=sent', { replace: true, inPage: true });
  });

  it('opens the sent ones from a notification, also for a home that is gone', async () => {
    apiRequest.mockResolvedValue({ viewings: [{ ...viewing, property: null, status: 'cancelled', cancelReason: 'Already sold' }] });
    show(true, '/account/viewings?show=sent');
    expect(await screen.findByText('This home is no longer listed')).toBeInTheDocument();
    expect(screen.getByText('Already sold')).toBeInTheDocument();
  });

  it('offers the next step when there is nothing, and a retry when loading failed', async () => {
    apiRequest.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ viewings: [] });
    show(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Browse homes' }));
    expect(navigate).toHaveBeenCalled();
  });
});
