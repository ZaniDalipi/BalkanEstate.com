/**
 * Characterization tests for the ad slots (P3-B8d), written against the code
 * before the split: the banner request per page, which booked banner a slot shows,
 * impression and click tracking, the preview mode from the admin link, the
 * sticky bar (its height variable, dismissal per session, network fill) and the
 * preview indicator. The network is stubbed at `fetch`; AdSense is mocked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdSlot from '@/src/features/promo/presentation/components/slot/Slot';
import StickyAdBanner, { STICKY_AD_HEIGHT_VAR } from '@/src/features/promo/StickyBar.lazy';
import AdPreviewIndicator from '@/src/features/promo/PreviewIndicator.lazy';

const h = vi.hoisted(() => ({ fill: false, stickySlot: undefined as string | undefined, replaceQuery: vi.fn() }));
vi.mock('@/src/features/promo/presentation/components/network/NetworkFill', () => ({
  default: ({ onUnfilled }: { onUnfilled?: () => void }) => <button type="button" onClick={onUnfilled}>network-ad</button>,
  useNetworkAdFill: () => h.fill,
  stickyNetworkSlot: () => h.stickySlot,
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), replaceQueryString: h.replaceQuery }));

type Call = { method: string; path: string };
let calls: Call[] = [];
let banners: unknown[];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const sent = (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path);

const banner = (id: string, placement: string, order: number) => ({
  id, title: `Ad ${id}`, advertiserName: 'Acme', imageUrl: `https://img.example/${id}.jpg`, linkUrl: `https://acme.example/${id}`,
  placement, page: 'home', isActive: true, isSticky: false, order,
});

let client: QueryClient;
const wrap = (ui: React.ReactElement) => <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
const setSearch = (search: string) => window.history.replaceState(null, '', `/${search}`);

// The test setup stubs sessionStorage with empty mocks; back it with a real store here.
const store = new Map<string, string>();
const session = window.sessionStorage as unknown as Record<'getItem' | 'setItem' | 'removeItem' | 'clear', ReturnType<typeof vi.fn>>;
session.getItem.mockImplementation((k: string) => store.get(k) ?? null);
session.setItem.mockImplementation((k: string, v: string) => { store.set(k, String(v)); });
session.removeItem.mockImplementation((k: string) => { store.delete(k); });
session.clear.mockImplementation(() => store.clear());

beforeEach(() => {
  calls = [];
  banners = [];
  h.fill = false;
  h.stickySlot = undefined;
  h.replaceQuery.mockClear();
  sessionStorage.clear();
  setSearch('');
  document.documentElement.style.removeProperty(STICKY_AD_HEIGHT_VAR);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    calls.push({ method: init?.method ?? 'GET', path: path + url.search });
    return path === '/promo-slots' ? json({ banners }) : json({});
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe('AdSlot', () => {
  it('loads the page banners once for every slot and shows the one at its index, by order', async () => {
    banners = [banner('b2', 'in-content', 2), banner('b1', 'in-content', 1), banner('s1', 'sidebar', 0)];
    render(wrap(<><AdSlot page="home" /><AdSlot page="home" index={1} /><AdSlot page="home" index={2} /></>));
    expect(await screen.findByRole('link', { name: 'Ad b1' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ad b2' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Ad s1' })).toBeNull();
    expect(sent('GET', '/promo-slots?page=home')).toHaveLength(1);
    expect(screen.getAllByText('ads.sponsored')).toHaveLength(2);
    const link = screen.getByRole('link', { name: 'Ad b1' });
    expect(link.getAttribute('href')).toBe('https://acme.example/b1');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer sponsored');
  });

  it('counts one impression per banner and a click on the banner', async () => {
    banners = [banner('b1', 'in-content', 0)];
    const { rerender } = render(wrap(<AdSlot page="home" />));
    await screen.findByRole('link', { name: 'Ad b1' });
    await waitFor(() => expect(sent('POST', '/promo-slots/b1/impression')).toHaveLength(1));
    rerender(wrap(<AdSlot page="home" className="x" />));
    fireEvent.click(screen.getByRole('link', { name: 'Ad b1' }));
    await waitFor(() => expect(sent('POST', '/promo-slots/b1/click')).toHaveLength(1));
    expect(sent('POST', '/promo-slots/b1/impression')).toHaveLength(1);
  });

  it('offers a close button on a booked banner only', async () => {
    const onDismiss = vi.fn();
    const { rerender } = render(wrap(<AdSlot page="home" dismiss={{ label: 'Hide ad', onDismiss }} />));
    await waitFor(() => expect(sent('GET', '/promo-slots?page=home')).toHaveLength(1));
    expect(screen.queryByRole('button', { name: 'Hide ad' })).toBeNull();
    banners = [banner('b1', 'in-content', 0)];
    await act(async () => { await client.invalidateQueries(); });
    rerender(wrap(<AdSlot page="home" dismiss={{ label: 'Hide ad', onDismiss }} />));
    fireEvent.click(await screen.findByRole('button', { name: 'Hide ad' }));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('lets AdSense fill an unbooked slot, then falls back to the placeholder when it has nothing', async () => {
    h.fill = true;
    render(wrap(<AdSlot page="home" showPlaceholder />));
    fireEvent.click(await screen.findByRole('button', { name: 'network-ad' }));
    expect(await screen.findByText('ads.yourAdHere')).toBeTruthy();
  });

  it('keeps AdSense out of slots that sit over content', async () => {
    h.fill = true;
    const { container } = render(wrap(<AdSlot page="home" allowNetworkFill={false} />));
    await waitFor(() => expect(sent('GET', '/promo-slots?page=home')).toHaveLength(1));
    expect(container.innerHTML).toBe('');
  });

  it('shows every unbooked slot in preview mode from the admin link, and remembers it for the session', async () => {
    setSearch('?adPreview=1&adFocus=sidebar');
    render(wrap(<AdSlot page="home" index={3} />));
    expect(await screen.findByText('ads.yourAdHere')).toBeTruthy();
    expect(sessionStorage.getItem('adPreviewMode')).toBe('1');
  });

  it('keeps hidePlaceholder slots empty even in preview', async () => {
    sessionStorage.setItem('adPreviewMode', '1');
    const { container } = render(wrap(<AdSlot page="home" hidePlaceholder />));
    await waitFor(() => expect(sent('GET', '/promo-slots?page=home')).toHaveLength(1));
    expect(container.innerHTML).toBe('');
  });
});

describe('StickyAdBanner', () => {
  it('shows the first sticky-bottom banner, counts it, and pads the page for it', async () => {
    banners = [banner('t2', 'sticky-bottom', 2), banner('t1', 'sticky-bottom', 1)];
    render(wrap(<StickyAdBanner page="home" />));
    expect(await screen.findByRole('link', { name: 'Ad t1' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Ad t2' })).toBeNull();
    await waitFor(() => expect(sent('POST', '/promo-slots/t1/impression')).toHaveLength(1));
    // Phone layout (no desktop match): 68px card + 8px gap.
    expect(document.documentElement.style.getPropertyValue(STICKY_AD_HEIGHT_VAR)).toBe('76px');
    fireEvent.click(screen.getByRole('link', { name: 'Ad t1' }));
    await waitFor(() => expect(sent('POST', '/promo-slots/t1/click')).toHaveLength(1));
  });

  it('remembers a dismissed banner for the session', async () => {
    banners = [banner('t1', 'sticky-bottom', 0)];
    const { unmount } = render(wrap(<StickyAdBanner page="home" />));
    fireEvent.click(await screen.findByRole('button', { name: 'ads.close' }));
    expect(screen.queryByRole('link', { name: 'Ad t1' })).toBeNull();
    expect(sessionStorage.getItem('ad-banner-dismissed:t1')).toBe('1');
    expect(document.documentElement.style.getPropertyValue(STICKY_AD_HEIGHT_VAR)).toBe('');
    unmount();
    const again = render(wrap(<StickyAdBanner page="home" />));
    await waitFor(() => expect(again.container.innerHTML).toBe(''));
  });

  it('renders nothing unbooked without network fill, and does not pad the page', async () => {
    const { container } = render(wrap(<StickyAdBanner page="home" />));
    await waitFor(() => expect(sent('GET', '/promo-slots?page=home')).toHaveLength(1));
    expect(container.innerHTML).toBe('');
    expect(document.documentElement.style.getPropertyValue(STICKY_AD_HEIGHT_VAR)).toBe('');
  });

  it('fills an unbooked bar from AdSense, and remembers when it is dismissed', async () => {
    h.fill = true;
    h.stickySlot = '123';
    const { unmount } = render(wrap(<StickyAdBanner page="home" />));
    expect(await screen.findByRole('button', { name: 'network-ad' })).toBeTruthy();
    expect(document.documentElement.style.getPropertyValue(STICKY_AD_HEIGHT_VAR)).toBe('76px');
    fireEvent.click(screen.getByRole('button', { name: 'ads.dismiss' }));
    expect(screen.queryByRole('button', { name: 'network-ad' })).toBeNull();
    expect(sessionStorage.getItem('ad-network-sticky-dismissed')).toBe('1');
    unmount();
    const again = render(wrap(<StickyAdBanner page="home" />));
    expect(again.container.innerHTML).toBe('');
  });

  it('drops the AdSense bar when Google has nothing', async () => {
    h.fill = true;
    h.stickySlot = '123';
    const { container } = render(wrap(<StickyAdBanner page="home" />));
    fireEvent.click(await screen.findByRole('button', { name: 'network-ad' }));
    expect(container.innerHTML).toBe('');
  });

  it('shows where the bar sits in preview mode', async () => {
    sessionStorage.setItem('adPreviewMode', '1');
    render(wrap(<StickyAdBanner page="home" />));
    expect(await screen.findByText('ads.stickyBottomBar')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'ads.close' })).toBeNull();
  });

  it('does not pad the page for a top bar', async () => {
    banners = [banner('top', 'sticky-top', 0)];
    render(wrap(<StickyAdBanner page="home" placement="sticky-top" />));
    expect(await screen.findByRole('link', { name: 'Ad top' })).toBeTruthy();
    expect(document.documentElement.style.getPropertyValue(STICKY_AD_HEIGHT_VAR)).toBe('');
  });
});

describe('AdPreviewIndicator', () => {
  it('stays hidden outside preview mode', () => {
    const { container } = render(<AdPreviewIndicator />);
    expect(container.innerHTML).toBe('');
  });

  it('explains preview mode and leaves it, dropping the preview params from the address', async () => {
    setSearch('?adPreview=1&adFocus=header&q=x');
    render(<><AdPreviewIndicator /></>);
    expect(await screen.findByText('ads.previewMode')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'ads.exitPreview' }));
    expect(sessionStorage.getItem('adPreviewMode')).toBeNull();
    expect(String(h.replaceQuery.mock.calls[0][0])).toBe('q=x');
    await waitFor(() => expect(screen.queryByText('ads.previewMode')).toBeNull());
  });
});
