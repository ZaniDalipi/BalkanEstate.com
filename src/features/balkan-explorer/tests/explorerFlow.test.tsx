import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import i18next from 'i18next';
import enHome from '@/src/i18n/locales/en/home.json';
import enCommon from '@/src/i18n/locales/en/common.json';

const h = vi.hoisted(() => ({
  reduce: false,
  hubs: {} as Record<string, unknown>,
  fail: false,
  requests: [] as string[],
  track: vi.fn(),
  i18n: null as unknown as import('i18next').i18n,
  io: [] as Array<(entries: Array<{ isIntersecting: boolean }>) => void>,
  fixed: new Map<string, import('i18next').TFunction>(),
}));

// Real English strings through a real i18next instance (the global setup's mock only echoes keys).
vi.mock('react-i18next', () => ({
  useTranslation: (ns: string | string[]) => {
    const id = [ns].flat().join(',');
    if (!h.fixed.has(id)) h.fixed.set(id, h.i18n.getFixedT('en', ns));
    return { t: h.fixed.get(id), i18n: h.i18n };
  },
  initReactI18next: { type: '3rdParty', init: () => undefined },
}));

vi.mock('@/src/infrastructure/api', () => ({
  apiRequest: (url: string) => {
    h.requests.push(url);
    if (h.fail) return Promise.reject(Object.assign(new Error('boom'), { statusCode: 400 }));
    return Promise.resolve(h.hubs[url.split('/').pop() as string]);
  },
}));
vi.mock('@/src/shared/components/marketing', () => ({ trackEvent: h.track }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal<typeof import('framer-motion')>()), useReducedMotion: () => h.reduce }));

import BalkanExplorerSection from '../presentation/components/BalkanExplorerSection';

const place = (slug: string, name: string, count: number) => ({ slug, name, count, indexableCount: count, indexable: true });
const country = (code: string, slug: string, name: string, count: number, cities: ReturnType<typeof place>[] = []) =>
  ({ ...place(slug, name, count), code, cities });
const hub = (deal: string, countries: unknown[]) => ({ deal, countries, generatedAt: '2026-01-01T00:00:00Z' });

const setHubs = () => {
  h.hubs = {
    sale: hub('sale', [
      country('MK', 'north-macedonia', 'North Macedonia', 90, [place('skopje', 'Skopje', 70), place('ohrid', 'Ohrid', 20)]),
      country('AL', 'albania', 'Albania', 40, [place('tirana', 'Tirana', 40)]),
    ]),
    rent: hub('rent', [country('MK', 'north-macedonia', 'North Macedonia', 10, [place('skopje', 'Skopje', 10)])]),
  };
};

// The section scrolls into view as soon as it is watched; tests can scroll it out and back.
class FakeIntersectionObserver {
  constructor(private cb: (entries: Array<{ isIntersecting: boolean }>) => void) { h.io.push(cb); }
  observe() { act(() => this.cb([{ isIntersecting: true }])); }
  disconnect() { /* nothing to release */ }
  unobserve() { /* nothing to release */ }
}

beforeEach(async () => {
  // The section mirrors the chosen country into the address bar: start each test on a clean URL.
  window.history.replaceState(null, '', '/');
  h.io = [];
  Object.defineProperty(window, 'IntersectionObserver', { writable: true, configurable: true, value: FakeIntersectionObserver });
  h.reduce = false; h.fail = false; h.requests = []; h.track.mockClear(); setHubs();
  h.fixed.clear();
  h.i18n = i18next.createInstance();
  await h.i18n.init({ lng: 'en', fallbackLng: 'en', resources: { en: { home: enHome, common: enCommon } }, interpolation: { escapeValue: false } });
});
afterEach(() => vi.restoreAllMocks());

const renderSection = (onNavigate = vi.fn()) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}><BalkanExplorerSection onNavigate={onNavigate} /></QueryClientProvider>,
  );
  return { onNavigate, ...view };
};
const chips = () => within(screen.getByRole('group', { name: 'Choose a country' }));

describe('Balkan explorer section', () => {
  it('names the section and lists all ten countries as buttons', async () => {
    renderSection();
    expect(screen.getByRole('heading', { level: 2, name: 'Your next home is closer than you think.' })).toBeTruthy();
    for (const name of ['Albania', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Greece', 'Kosovo', 'Montenegro', 'North Macedonia', 'Romania', 'Serbia']) {
      expect(chips().getByRole('button', { name: new RegExp(name) })).toBeTruthy();
    }
    expect(chips().getAllByRole('button')).toHaveLength(10);
  });

  it('asks for the numbers with two requests, not one per country', async () => {
    renderSection();
    await waitFor(() => expect(h.requests).toHaveLength(2));
    expect([...h.requests].sort()).toEqual(['/market-pages/rent', '/market-pages/sale']);
  });

  it('shows placeholders while loading, then the real counts', async () => {
    renderSection();
    expect(document.querySelectorAll('.animate-shimmer').length).toBeGreaterThan(0);
    await waitFor(() => expect(chips().getByRole('button', { name: /North Macedonia/ }).textContent).toContain('100'));
    expect(chips().getByRole('button', { name: /Albania/ }).textContent).toContain('40');
    expect(chips().getByRole('button', { name: /Serbia/ }).textContent).toContain('0');
  });

  it('selecting a country updates the card, the country field and the pressed state; reset restores the region', async () => {
    const user = userEvent.setup();
    renderSection();
    await waitFor(() => expect(chips().getByRole('button', { name: /North Macedonia/ }).textContent).toContain('100'));
    await user.click(chips().getByRole('button', { name: /North Macedonia/ }));
    expect(chips().getByRole('button', { name: /North Macedonia/ }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByLabelText('Country', { exact: true }) as HTMLSelectElement).value).toBe('north-macedonia');
    await waitFor(() => expect(screen.getByRole('heading', { level: 3, name: /North Macedonia/ })).toBeTruthy());
    const stat = (label: string) => screen.getByText(label).closest('div')!.textContent;
    expect(stat('For sale')).toContain('90');
    expect(stat('For rent')).toContain('10');
    // Skopje is offered twice: as a chip in the card and as a dot on the map.
    expect(screen.getAllByRole('button', { name: /Skopje/ })).toHaveLength(2);

    // One on the map itself and one in the details card: both reset.
    const resets = screen.getAllByRole('button', { name: 'Reset map view' });
    expect(resets).toHaveLength(2);
    await user.click(resets[0]);
    expect((screen.getByLabelText('Country', { exact: true }) as HTMLSelectElement).value).toBe('');
    expect(chips().getByRole('button', { name: /North Macedonia/ }).getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps the country when the other filters change', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(chips().getByRole('button', { name: /Albania/ }));
    await user.click(screen.getByRole('radio', { name: 'Rent' }));
    await user.selectOptions(screen.getByLabelText('Property type'), 'house');
    expect((screen.getByLabelText('Country', { exact: true }) as HTMLSelectElement).value).toBe('albania');
  });

  it('highlights the map country chosen in the dropdown', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.selectOptions(screen.getByLabelText('Country', { exact: true }), 'serbia');
    expect(chips().getByRole('button', { name: /Serbia/ }).getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('button[aria-pressed="true"][aria-label="Serbia"]')).not.toBeNull();
  });

  it('limits the city list to the selected country and forgets the city when the country changes', async () => {
    const user = userEvent.setup();
    renderSection();
    const city = screen.getByLabelText('City') as HTMLSelectElement;
    expect(city.disabled).toBe(true);
    await user.selectOptions(screen.getByLabelText('Country', { exact: true }), 'north-macedonia');
    const options = [...city.options].map((o) => o.value);
    expect(options).toContain('Skopje');
    expect(options).not.toContain('Tirana');
    await user.selectOptions(city, 'Skopje');
    expect(city.value).toBe('Skopje');
    await user.selectOptions(screen.getByLabelText('Country', { exact: true }), 'albania');
    expect(city.value).toBe('');
    expect([...city.options].map((o) => o.value)).toContain('Tirana');
  });

  it('searches on the real routes with a shareable URL', async () => {
    const user = userEvent.setup();
    const { onNavigate } = renderSection();
    await user.selectOptions(screen.getByLabelText('Country', { exact: true }), 'north-macedonia');
    await user.selectOptions(screen.getByLabelText('City'), 'Skopje');
    await user.selectOptions(screen.getByLabelText('Property type'), 'apartment');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(onNavigate).toHaveBeenLastCalledWith('/search?country=north-macedonia&city=Skopje&propertyType=apartment',
      { filters: { deal: 'sale', countryKey: 'north-macedonia', city: 'Skopje', propertyType: 'apartment' } });
    await user.click(screen.getByRole('radio', { name: 'Rent' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(onNavigate.mock.lastCall![0]).toBe('/rentals?country=north-macedonia&city=Skopje&propertyType=apartment');
  });

  it('opens the same results map-first from "Explore on map"', async () => {
    const user = userEvent.setup();
    const { onNavigate } = renderSection();
    await user.click(chips().getByRole('button', { name: /Albania/ }));
    await user.click(await screen.findByRole('button', { name: 'Explore on map' }));
    expect(onNavigate).toHaveBeenLastCalledWith('/search?country=albania', expect.objectContaining({ mapFirst: true }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Explore properties' })).toBeTruthy());
    await user.click(await screen.findByRole('button', { name: 'Explore properties' }));
    expect(onNavigate.mock.lastCall![0]).toBe('/search?country=albania');
    expect(onNavigate.mock.lastCall![1]).not.toHaveProperty('mapFirst');
  });

  it('says plainly that a country has no listings, and offers to be the first', async () => {
    const user = userEvent.setup();
    renderSection();
    await waitFor(() => expect(chips().getByRole('button', { name: /North Macedonia/ }).textContent).toContain('100'));
    await user.click(chips().getByRole('button', { name: /Serbia/ }));
    expect(await screen.findByText('No properties listed in Serbia yet')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'List a property' }).getAttribute('href')).toMatch(/create-listing/);
    expect(screen.queryByRole('button', { name: 'Explore properties' })).toBeNull();
  });

  it('does not claim zero when the numbers could not be loaded: it says so and can retry', async () => {
    h.fail = true; // a rejected request (not retried, so the error shows at once)
    const user = userEvent.setup();
    renderSection();
    await user.click(chips().getByRole('button', { name: /Albania/ }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('could not be loaded');
    expect(screen.queryByText(/No properties listed/)).toBeNull();
    h.fail = false;
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('works from the keyboard', async () => {
    const user = userEvent.setup();
    renderSection();
    chips().getByRole('button', { name: /Greece/ }).focus();
    await user.keyboard('{Enter}');
    expect(chips().getByRole('button', { name: /Greece/ }).getAttribute('aria-pressed')).toBe('true');
    await user.keyboard('{Escape}');
    expect(chips().getByRole('button', { name: /Greece/ }).getAttribute('aria-pressed')).toBe('false');
    await user.tab();
    await user.keyboard(' ');
    expect(document.querySelectorAll('[role="group"] button[aria-pressed="true"]')).toHaveLength(1);
  });

  it('selects a country when its area on the map is tapped', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(document.querySelector('g[data-country="croatia"] path')!);
    expect(chips().getByRole('button', { name: /Croatia/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the markers tappable on narrow screens, and wraps the country chips instead of scrolling', () => {
    renderSection();
    expect(document.querySelector('button[aria-label="Albania"]')!.className).not.toContain('pointer-events-none');
    const group = screen.getByRole('group', { name: 'Choose a country' });
    expect(group.className).toContain('flex-wrap');
    expect(group.className).not.toContain('overflow-x-auto');
  });

  it('reports meaningful interactions only', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.hover(chips().getByRole('button', { name: /Albania/ }));
    expect(h.track).not.toHaveBeenCalledWith('explorer_country_selected', expect.anything());
    await user.click(chips().getByRole('button', { name: /Albania/ }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(h.track).toHaveBeenCalledWith('explorer_country_selected', { country: 'albania' });
    expect(h.track).toHaveBeenCalledWith('explorer_search_submitted', { deal: 'sale', country: 'albania', has_city: false, property_type: 'any' });
  });
});

describe('motion preferences', () => {
  it('pauses the travelling lights while off screen and resumes them on return; the section view is counted once', () => {
    renderSection();
    expect(document.querySelectorAll('.bx-streak').length).toBeGreaterThan(0);
    act(() => h.io.forEach((cb) => cb([{ isIntersecting: false }])));
    expect(document.querySelectorAll('.bx-streak')).toHaveLength(0);
    act(() => h.io.forEach((cb) => cb([{ isIntersecting: true }])));
    expect(document.querySelectorAll('.bx-streak').length).toBeGreaterThan(0);
    expect(h.track.mock.calls.filter(([name]) => name === 'explorer_section_viewed')).toHaveLength(1);
  });

  it('lets the lights rest after a while, to save energy, and wakes them when the visitor acts', async () => {
    // Only the timers: faking requestAnimationFrame too would strand framer-motion's frame loop for the tests after this one.
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
    try {
      renderSection();
      expect(document.querySelectorAll('.bx-streak').length).toBeGreaterThan(0);
      await act(async () => { await vi.advanceTimersByTimeAsync(13_000); });
      expect(document.querySelectorAll('.bx-streak')).toHaveLength(0);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(chips().getByRole('button', { name: /Albania/ }));
      expect(document.querySelectorAll('.bx-streak').length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('draws the travelling lights only when motion is allowed', () => {
    const full = renderSection();
    expect(document.querySelectorAll('.bx-streak').length).toBeGreaterThan(0);
    full.unmount();
    h.reduce = true;
    renderSection();
    expect(document.querySelectorAll('.bx-streak')).toHaveLength(0);
    expect(document.querySelectorAll('button[aria-label]').length).toBeGreaterThanOrEqual(10);
  });

  it('clicking a city on the map asks first; Not now stays, confirming searches that city', async () => {
    const user = userEvent.setup();
    const { onNavigate, container } = renderSection();
    await waitFor(() => expect(chips().getByRole('button', { name: /North Macedonia/ }).textContent).toContain('100'));
    await user.click(chips().getByRole('button', { name: /North Macedonia/ }));
    const dot = await waitFor(() => {
      const label = Array.from(container.querySelectorAll('svg text')).find((t) => t.textContent === 'Skopje');
      if (!label) throw new Error('no city yet');
      return label.parentElement as unknown as SVGGElement;
    });
    await user.click(dot);
    expect(await screen.findByRole('dialog', { name: 'Search in Skopje?' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onNavigate).not.toHaveBeenCalled();

    await user.click(dot);
    await user.click(await screen.findByRole('button', { name: 'Search in Skopje' }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate.mock.calls[0][0]).toContain('city=Skopje');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

const PRICE_TABLE = {
  generatedAt: '2026-12-01T00:00:00Z',
  minSample: 5,
  countries: [{
    slug: 'north-macedonia', name: 'North Macedonia', code: 'MK',
    sale: { listingCount: 90, pricedCount: 80, priceMedian: 90_000, pricePerSqmMedian: 1200, pricePerSqmCount: 60 },
    rent: { listingCount: 10, pricedCount: 10, priceMedian: 400, pricePerSqmMedian: null, pricePerSqmCount: 0 },
    cities: [{
      slug: 'skopje', name: 'Skopje',
      sale: { listingCount: 70, pricedCount: 60, priceMedian: 120_000, pricePerSqmMedian: 1500, pricePerSqmCount: 50 },
      rent: { listingCount: 10, pricedCount: 10, priceMedian: 450, pricePerSqmMedian: null, pricePerSqmCount: 0 },
    }],
  }],
};

const selectMacedonia = async (user: ReturnType<typeof userEvent.setup>) => {
  await waitFor(() => expect(chips().getByRole('button', { name: /North Macedonia/ }).textContent).toContain('100'));
  await user.click(chips().getByRole('button', { name: /North Macedonia/ }));
  return screen.findByRole('group', { name: 'Cities in North Macedonia' });
};

describe('map interactions', () => {
  it('fades the other countries\' links further once a country is chosen', async () => {
    const user = userEvent.setup();
    renderSection();
    const faded = () => Array.from(document.querySelectorAll<SVGGElement>('g[style*="opacity"]')).filter((g) => g.style.opacity === '0.05');
    expect(faded()).toHaveLength(0);
    await user.click(chips().getByRole('button', { name: /Albania/ }));
    expect(faded().length).toBeGreaterThan(0);
  });

  // jsdom cannot focus SVG elements, so this drives the keys directly; the e2e suite checks real focus.
  it('reaches the city dots by keyboard: one tab stop, arrows move it, Enter asks', async () => {
    const user = userEvent.setup();
    renderSection();
    const cities = await selectMacedonia(user);
    const dots = within(cities).getAllByRole('button');
    const tabbable = () => dots.filter((d) => d.getAttribute('tabindex') === '0');
    expect(dots.length).toBeGreaterThan(1);
    expect(tabbable()).toEqual([dots[0]]);
    fireEvent.keyDown(dots[0], { key: 'ArrowDown' });
    expect(tabbable()).toEqual([dots[1]]);
    fireEvent.keyDown(dots[1], { key: 'End' });
    expect(tabbable()).toEqual([dots[dots.length - 1]]);
    fireEvent.keyDown(within(cities).getByRole('button', { name: /^Skopje, properties: \d+$/ }), { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: 'Search in Skopje?' })).toBeTruthy();
  });

  it('shows the city\'s typical price in the dialog, with placeholders while it loads', async () => {
    let release: (table: unknown) => void = () => undefined;
    h.hubs['market-prices'] = new Promise((resolve) => { release = resolve; });
    const user = userEvent.setup();
    renderSection();
    const cities = await selectMacedonia(user);
    expect(h.requests).not.toContain('/market-prices');
    await user.click(within(cities).getByRole('button', { name: /^Skopje, properties: \d+$/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Search in Skopje?' });
    expect(within(dialog).queryByTestId('bx-city-price-loading')).toBeTruthy();
    act(() => release(PRICE_TABLE));
    await waitFor(() => expect(dialog.textContent).toMatch(/Typical asking price: €120,000/));
    expect(dialog.textContent).toContain('€1,500/m²');
  });

  it('shows no price when the table has none for the city', async () => {
    h.hubs['market-prices'] = { ...PRICE_TABLE, countries: [] };
    const user = userEvent.setup();
    renderSection();
    const cities = await selectMacedonia(user);
    await user.click(within(cities).getByRole('button', { name: /^Skopje, properties: \d+$/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Search in Skopje?' });
    await waitFor(() => expect(within(dialog).queryByTestId('bx-city-price-loading')).toBeNull());
    expect(dialog.textContent).not.toContain('Typical');
  });

  it('keeps the chosen country in the address bar, and opens on it from a shared link', async () => {
    const user = userEvent.setup();
    const first = renderSection();
    await user.click(chips().getByRole('button', { name: /Albania/ }));
    expect(window.location.search).toBe('?country=albania');
    await user.click(screen.getAllByRole('button', { name: 'Reset map view' })[0]);
    expect(window.location.search).toBe('');
    first.unmount();

    window.history.replaceState(null, '', '/?ref=mail&country=serbia');
    renderSection();
    expect(chips().getByRole('button', { name: /Serbia/ }).getAttribute('aria-pressed')).toBe('true');
    expect(window.location.search).toBe('?ref=mail&country=serbia');
  });

  it('copies a link to the chosen country', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderSection();
    await user.click(chips().getByRole('button', { name: /Greece/ }));
    await user.click(await screen.findByRole('button', { name: 'Share' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\?country=greece#explore-balkans$/));
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeTruthy();
  });

  it('zooms with the buttons, and Reset brings back the whole map', async () => {
    const user = userEvent.setup();
    renderSection();
    expect(screen.getByRole('button', { name: 'Zoom out' }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Reset map view' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    // jsdom does not paint the camera's viewBox (the e2e suite measures it): check what the controls offer instead.
    expect(screen.getByRole('button', { name: 'Zoom out' }).hasAttribute('disabled')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Reset map view' }));
    expect(screen.queryByRole('button', { name: 'Reset map view' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Zoom out' }).hasAttribute('disabled')).toBe(true);
  });
});
