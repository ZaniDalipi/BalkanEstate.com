import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCEPT_ALL, DENY_ALL, saveConsentRecord } from '@/src/shared/utils/cookieConsent';
import { recordVisitorEvent } from '@/src/shared/analytics/visitorEvents';
import { useVisitorEvents } from './useVisitorEvents';

const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', () => ({ apiRequest }));

const Site: React.FC<{ allowed: boolean }> = ({ allowed }) => {
  const navigate = useNavigate();
  useVisitorEvents(allowed);
  const go = (to: string) => { window.history.replaceState(null, '', to); navigate(to); };
  return (
    <>
      {['/en/search', '/en/pricing', '/en/subscribe', '/en/admin/users'].map((to) => <button key={to} onClick={() => go(to)}>{to}</button>)}
      <button data-track="message_seller" onClick={(event) => event.stopPropagation()}><span>Message Ana</span></button>
      <button>Not counted</button>
    </>
  );
};

/** The storages of the test setup keep nothing. */
const storage = () => {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value); }, removeItem: (key: string) => { kept.delete(key); } };
};

const show = (allowed = true) => render(<MemoryRouter initialEntries={['/en']}><Site allowed={allowed} /></MemoryRouter>);
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const sent = () => apiRequest.mock.calls.map(([, { body }]) => [body.eventType, body.pagePath, body.label]);

describe('counting visits for the heatmap', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    apiRequest.mockReset().mockResolvedValue({ success: true });
    vi.stubGlobal('localStorage', storage());
    vi.stubGlobal('sessionStorage', storage());
    window.history.replaceState(null, '', '/en');
    saveConsentRecord(ACCEPT_ALL, 'accepted');
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('counts each page once, without the one that only leads on and without the admin pages', () => {
    show();
    wait(1000);
    fireEvent.click(screen.getByText('/en/pricing'));
    wait(100);
    fireEvent.click(screen.getByText('/en/subscribe'));
    wait(1000);
    fireEvent.click(screen.getByText('/en/admin/users'));
    wait(5000);
    expect(sent()).toEqual([['page_view', '/en', undefined], ['page_view', '/en/subscribe', undefined]]);
    const visits = new Set(apiRequest.mock.calls.map(([, { body }]) => body.sessionId));
    expect(visits.size).toBe(1);
  });

  it('counts the marked buttons by their own name, never by the text on them', () => {
    show();
    fireEvent.click(screen.getByText('Message Ana'));
    fireEvent.click(screen.getByText('Not counted'));
    expect(sent()).toEqual([['button_click', '/en', 'message_seller']]);
  });

  it('counts nothing and keeps nothing for a visitor who did not allow it', () => {
    saveConsentRecord(DENY_ALL, 'rejected');
    show(false);
    wait(1000);
    fireEvent.click(screen.getByText('Message Ana'));
    recordVisitorEvent('subscription_button_click', 'seller_pro_yearly');
    expect(apiRequest).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('balkanestate_visit')).toBeNull();
  });

  it('stays the same visit when the page is loaded again, and ends when it is no longer allowed', () => {
    const first = show();
    wait(1000);
    first.unmount();
    const next = show(false);
    next.rerender(<MemoryRouter initialEntries={['/en']}><Site allowed /></MemoryRouter>);
    wait(1000);
    const [one, two] = apiRequest.mock.calls.map(([, { body }]) => body.sessionId);
    expect(two).toBe(one);
    saveConsentRecord(DENY_ALL, 'rejected');
    next.rerender(<MemoryRouter initialEntries={['/en']}><Site allowed={false} /></MemoryRouter>);
    expect(sessionStorage.getItem('balkanestate_visit')).toBeNull();
  });

  it('does not disturb the visitor when it cannot be sent', async () => {
    apiRequest.mockRejectedValue(new Error('offline'));
    show();
    wait(1000);
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText('Not counted')).toBeInTheDocument();
  });
});
