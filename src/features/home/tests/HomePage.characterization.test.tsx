/**
 * Characterization of the home page as it behaves today: which sections it
 * renders and in what order, which requests it makes on mount, and where the
 * hero's search and the category tiles send the visitor. Written before the
 * Balkan explorer was added so the addition can be checked against it.
 *
 * Every section is replaced by a labelled stub: this pins HomePage's own
 * behaviour (composition, data, navigation), not the sections', which have
 * their own tests.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { rememberSearch } from '@/src/features/search/data/lastSearch';

const h = vi.hoisted(() => ({
  navigate: vi.fn(),
  dispatch: vi.fn(),
  getProperties: vi.fn(),
  hero: null as null | { onSearch: (q?: string) => void; onNavigate: (p: string) => void },
  categories: null as null | { onCategoryClick: (type: string, listing?: string) => void },
  authed: false,
  explorerShown: true,
  explorer: null as null | { onNavigate: (path: string, o: { mapFirst?: boolean; filters: unknown }) => void },
}));

// Harness: the migrated feature indexes this page imports reach src/i18n, which registers initReactI18next.
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } }), initReactI18next: { type: '3rdParty', init: () => {} } }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    dispatch: h.dispatch,
    state: {
      isAuthenticated: h.authed, currentUser: h.authed ? { id: 'u1' } : null,
      savedSearches: [], savedHomes: [], conversations: [],
    },
  }),
}));
vi.mock('@/src/shared/components/seo', () => ({ SEO: ({ title }: { title: string }) => <meta data-testid="seo" content={title} /> }));
vi.mock('@/src/features/properties/data/propertyApi', () => ({ getProperties: h.getProperties }));
vi.mock('@/src/features/agents/data/agentApi', () => ({ getAllAgents: vi.fn().mockResolvedValue({ agents: [] }) }));
vi.mock('@/src/features/agencies/data/agencyApi', () => ({ getAgencies: vi.fn().mockResolvedValue({ agencies: [] }) }));
vi.mock('@/src/features/cities/data/cityApi', () => ({ getFeaturedCities: vi.fn().mockResolvedValue([]) }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.navigate, localizePath: (p: string) => p }));
vi.mock('@/shared/utils/pwa', () => ({ shouldOpenInNewTab: () => false }));
vi.mock('@/src/shared/utils/slug', () => ({ generatePropertySlug: (p: { id: string }) => p.id }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => <footer data-testid="footer" /> }));
vi.mock('@/src/features/promo', () => ({
  AdSlot: () => <div data-testid="ad-slot" />,
  SideRailAds: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/src/features/home/presentation/components/effects/glass-cards', () => ({ StackedCards: () => <div data-testid="stacked-cards" /> }));
vi.mock('../presentation/components/HeroSection', () => ({
  default: (props: { onSearch: (q?: string) => void; onNavigate: (p: string) => void }) => { h.hero = props; return <div data-testid="hero" />; },
}));
vi.mock('../presentation/components/CityShowcaseSection', () => ({ default: () => <div data-testid="city-showcase" /> }));
vi.mock('../presentation/components/AppShowcaseSection', () => ({ default: () => <div data-testid="app-showcase" /> }));
vi.mock('../presentation/components/QuickAccessSection', () => ({ default: () => <div data-testid="quick-access" /> }));
vi.mock('../presentation/components/CategoriesSection', () => ({
  default: (props: { onCategoryClick: (type: string, listing?: string) => void }) => { h.categories = props; return <div data-testid="categories" />; },
}));
for (const name of ['RecentlyViewedSection', 'HomeSpecialOffersSection', 'TopAgentsSection', 'TopAgenciesSection', 'PopularCitiesSection',
  'BalkanVillaDestinationsSection', 'HowItWorksSection', 'CTASection', 'NewsSection', 'TestimonialsSection']) {
  vi.doMock(`../presentation/components/${name}`, () => ({ default: () => <div data-testid={name} /> }));
}
vi.mock('../presentation/components/residences/HomeResidencesSection', () => ({ default: () => <div data-testid="residences" /> }));
vi.mock('../presentation/components/businesses/HomeBusinessesSection', () => ({ default: () => <div data-testid="businesses" /> }));
vi.mock('../presentation/components/businesses/HomeProfessionalsSection', () => ({ default: () => <div data-testid="professionals" /> }));
vi.mock('@/src/features/listing-events/HomeEventsSection.lazy', () => ({ default: () => <div data-testid="events" /> }));

vi.mock('@/src/features/balkan-explorer', () => ({
  ExplorerFallback: () => <div data-testid="explorer-fallback" />,
  useExplorerShown: () => h.explorerShown,
}));
vi.mock('@/src/features/balkan-explorer/BalkanExplorerSection.lazy', () => ({
  default: (props: NonNullable<typeof h.explorer>) => { h.explorer = props; return <div data-testid="explorer" />; },
}));

import HomePage from '../presentation/pages/HomePage';
import { searchPageStateNow, updateSearchPageState } from '@/src/features/search';

/** A view state the home page's searches must replace. */
const staleSearchView = () => updateSearchPageState({ mobileView: 'list', focusMapOnProperty: { lat: 1, lng: 1, address: 'old' } });

const renderHome = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(<QueryClientProvider client={client}><HomePage /></QueryClientProvider>);
  await waitFor(() => expect(h.getProperties).toHaveBeenCalled());
  return view;
};

beforeEach(() => {
  rememberSearch('');
  vi.clearAllMocks();
  h.authed = false;
  h.explorerShown = true;
  h.getProperties.mockResolvedValue([]);
});

describe('HomePage (characterization)', () => {
  it('renders the page title, the hero first and the footer last', async () => {
    const { container } = await renderHome();
    expect(screen.getByTestId('seo').getAttribute('content')).toBe('home:seo.title');
    const order = [...container.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid'));
    expect(order[0]).toBe('seo');
    expect(order[1]).toBe('hero');
    expect(order[order.length - 1]).toBe('footer');
  });

  it('asks for the 20 newest listings once, and nothing else it owns', async () => {
    await renderHome();
    expect(h.getProperties).toHaveBeenCalledTimes(1);
    expect(h.getProperties).toHaveBeenCalledWith({ sortBy: 'newest' }, { limit: 20 });
  });

  it('shows the join call-to-action to visitors only', async () => {
    h.authed = false;
    const anon = await renderHome();
    await waitFor(() => expect(anon.queryByTestId('CTASection')).not.toBeNull());
    anon.unmount();
    h.authed = true;
    const signedIn = await renderHome();
    await waitFor(() => expect(signedIn.queryByTestId('quick-access')).not.toBeNull());
    expect(signedIn.queryByTestId('CTASection')).toBeNull();
  });

  it('opens the search page with the typed text', async () => {
    await renderHome();
    staleSearchView();
    act(() => h.hero!.onSearch('Tirana'));
    expect(h.navigate).toHaveBeenCalledWith('/search?q=Tirana', { direction: 'forward' });
    // The search page's view state moved from AppContext into the search feature.
    expect(searchPageStateNow()).toMatchObject({ mobileView: 'map', focusMapOnProperty: null });
  });

  it('sends a rental category tile to /rentals and a sale one to /search', async () => {
    await renderHome();
    await waitFor(() => expect(h.categories).not.toBeNull());
    act(() => h.categories!.onCategoryClick('apartment', 'rent'));
    expect(h.navigate).toHaveBeenLastCalledWith('/rentals', { direction: 'forward' });
    act(() => h.categories!.onCategoryClick('house', 'sale'));
    // The tile's type is in the link, so it survives a reload.
    expect(h.navigate).toHaveBeenLastCalledWith('/search?propertyType=house', { direction: 'forward' });
  });

  it('forwards the hero navigation unchanged', async () => {
    await renderHome();
    act(() => h.hero!.onNavigate('/villas'));
    expect(h.navigate).toHaveBeenCalledWith('/villas', { direction: 'forward' });
  });
});

/** Added with the Balkan explorer: where it sits, and how it hands a search to the app. */
describe('HomePage with the Balkan explorer', () => {
  it('shows the explorer straight after the hero, with its fallback until it has loaded', async () => {
    const { container } = await renderHome();
    expect(container.querySelector('[data-testid="hero"] + [data-testid="explorer-fallback"], [data-testid="hero"] + [data-testid="explorer"]')).not.toBeNull();
    await waitFor(() => expect(screen.queryByTestId('explorer')).not.toBeNull());
    const order = [...container.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid'));
    expect(order.indexOf('explorer')).toBe(order.indexOf('hero') + 1);
    expect(order.indexOf('explorer')).toBeLessThan(order.indexOf('ad-slot'));
  });

  it('opens the explorer\'s results from the link alone', async () => {
    await renderHome();
    await waitFor(() => expect(h.explorer).not.toBeNull());
    staleSearchView();
    act(() => h.explorer!.onNavigate('/search?country=albania&city=Tirana', {
      mapFirst: true, filters: { deal: 'sale', countryKey: 'albania', city: 'Tirana', propertyType: 'any' },
    }));
    expect(searchPageStateNow()).toMatchObject({ mobileView: 'map', focusMapOnProperty: null });
    expect(h.navigate).toHaveBeenLastCalledWith('/search?country=albania&city=Tirana', { direction: 'forward' });
  });

  it('leaves the explorer out on phones: neither the section nor its stand-in is rendered', async () => {
    h.explorerShown = false;
    const { container } = await renderHome();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId('explorer')).toBeNull();
    expect(screen.queryByTestId('explorer-fallback')).toBeNull();
    const order = [...container.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid'));
    expect(order.indexOf('ad-slot')).toBeGreaterThan(order.indexOf('hero'));
  });

  it('does not make the explorer\'s requests itself: the home page still asks for its 20 listings once', async () => {
    await renderHome();
    expect(h.getProperties).toHaveBeenCalledTimes(1);
  });
});
