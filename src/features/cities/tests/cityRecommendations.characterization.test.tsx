/**
 * Characterization of the explore-cities page and its city card before they
 * are split: the country filter (URL and footer event), the load error and
 * retry, opening a city, the search hand-off and the card's figures and
 * photo fallback.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CityMarketData } from '@/src/shared/types';

const apiRequest = vi.fn();
const getFeaturedCities = vi.fn();
const updateSearchPageState = vi.fn();
const navigate = vi.fn();
const searchLocation = vi.fn();
const findPlace = vi.fn();
const openUnfilteredSearch = vi.fn();

/**
 * Harness: the page asks for its cities through the feature's own API
 * (`/cities/featured?limit=N`); those requests go to `getFeaturedCities`, the
 * rest (saved cities) to `apiRequest`.
 */
const routeRequest = async (path: string, ...rest: unknown[]) => {
  if (path.startsWith('/cities/featured')) {
    const limit = Number(new URL(path, 'http://x').searchParams.get('limit'));
    return { cities: await getFeaturedCities(limit) };
  }
  return apiRequest(path, ...rest);
};

vi.mock('@/src/infrastructure/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/infrastructure/api')>()),
  apiRequest: (path: string, ...rest: unknown[]) => routeRequest(path, ...rest),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: false, currentUser: null }, dispatch: vi.fn(), updateSearchPageState }),
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...args: unknown[]) => navigate(...args) }));
vi.mock('@/src/infrastructure/geo/osmService', () => ({ searchLocation: (...args: unknown[]) => searchLocation(...args) }));
vi.mock('@/src/features/search', () => ({
  findPlace: (...args: unknown[]) => findPlace(...args),
  openUnfilteredSearch: (...args: unknown[]) => openUnfilteredSearch(...args),
  // The search page's view state moved from AppContext into the search feature.
  updateSearchPageState: (...args: unknown[]) => updateSearchPageState(...args),
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => <footer /> }));
vi.mock('@/src/shared/components/seo', () => ({ SEO: () => null }));
vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/src/features/cities/presentation/components/explore/ExploreCitiesHeroBanner', () => ({
  default: (props: { totalCities: number; totalListings: number; avgGrowth: number; selectedCountry: string }) => (
    <div data-testid="hero">
      {`${props.totalCities}|${props.totalListings}|${props.avgGrowth}|${props.selectedCountry}`}
    </div>
  ),
}));

import CityRecommendations from '@/src/features/cities/presentation/pages/CityRecommendations';

const city = (overrides: Partial<CityMarketData> = {}): CityMarketData => ({
  _id: 'c1',
  city: 'Tirana',
  country: 'Albania',
  countryCode: 'AL',
  avgPricePerSqm: 2400,
  medianPrice: 168000,
  priceGrowthYoY: 9,
  priceGrowthMoM: 0.7,
  averageDaysOnMarket: 38,
  listingsCount: 120,
  soldLastMonth: 8,
  demandScore: 82,
  rentalYield: 5.4,
  investmentScore: 78,
  topNeighborhoods: ['Blloku'],
  marketTrend: 'rising',
  highlights: ['Strong demand', 'New metro', 'Tourism', 'Fourth'],
  lastUpdated: '2026-09-01T00:00:00.000Z',
  dataSource: 'gemini',
  featured: true,
  displayOrder: 0,
  ...overrides,
});

const cities = [
  city(),
  city({ _id: 'c2', city: 'Belgrade', country: 'Serbia', countryCode: 'RS', listingsCount: 80, priceGrowthYoY: 5, demandScore: 50, investmentScore: 30, marketTrend: 'declining' }),
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <CityRecommendations />
    </QueryClientProvider>,
  );
}

const card = (name: string) => screen.getByRole('heading', { name }).closest('.group') as HTMLElement
  ?? screen.getByText(name).closest('[class*="rounded"]') as HTMLElement;

describe('CityRecommendations (characterization)', () => {
  beforeEach(() => {
    apiRequest.mockReset().mockResolvedValue({ cities: [], count: 0, limit: 50 });
    getFeaturedCities.mockReset().mockResolvedValue(cities);
    updateSearchPageState.mockReset();
    navigate.mockReset();
    searchLocation.mockReset().mockResolvedValue([]);
    findPlace.mockReset().mockReturnValue({ lat: 41.33, lng: 19.82 });
    openUnfilteredSearch.mockReset();
    window.history.replaceState(null, '', '/explore-cities');
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('asks for 100 featured cities and sums them up for the hero', async () => {
    renderPage();
    expect(await screen.findByTestId('hero')).toHaveTextContent('2|200|7|all');
    expect(getFeaturedCities).toHaveBeenCalledWith(100);
    expect(screen.getByText('cards.allCitiesTitle')).toBeInTheDocument();
  });

  it('pre-selects the country from the URL', async () => {
    window.history.replaceState(null, '', '/explore-cities?country=Serbia');
    renderPage();
    expect(await screen.findByTestId('hero')).toHaveTextContent('2|200|7|Serbia');
    expect(screen.getByText('Belgrade')).toBeInTheDocument();
    expect(screen.queryByText('Tirana')).not.toBeInTheDocument();
    expect(screen.getByText('cards.countryTitle')).toBeInTheDocument();
  });

  it('follows the country chosen in the footer', async () => {
    renderPage();
    await screen.findByText('Tirana');
    act(() => {
      window.dispatchEvent(new CustomEvent('country-filter-change', { detail: 'Albania' }));
    });
    expect(screen.queryByText('Belgrade')).not.toBeInTheDocument();
    expect(screen.getByText('Tirana')).toBeInTheDocument();
  });

  it('shows a load error with a retry that asks again', async () => {
    getFeaturedCities.mockRejectedValueOnce(new Error('offline'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('exploreCities:loadError.title');
    fireEvent.click(screen.getByRole('button', { name: 'common:loadError.retry' }));
    expect(await screen.findByText('Tirana')).toBeInTheDocument();
    expect(getFeaturedCities).toHaveBeenCalledTimes(2);
  });

  it('says so when there are no cities', async () => {
    getFeaturedCities.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('empty.title')).toBeInTheDocument();
  });

  it('opens a city dashboard from its card', async () => {
    renderPage();
    fireEvent.click(await screen.findByText('Belgrade'));
    expect(navigate).toHaveBeenCalledWith('/explore-cities/Belgrade/Serbia');
  });

  it('opens the search on a city from its card without opening the dashboard', async () => {
    renderPage();
    await screen.findByText('Tirana');
    fireEvent.click(screen.getAllByRole('button', { name: /footer.viewListings/ })[0]);
    await waitFor(() => expect(openUnfilteredSearch).toHaveBeenCalledWith(null));
    expect(navigate).not.toHaveBeenCalled();
    expect(updateSearchPageState).toHaveBeenCalledWith({
      searchBoxText: 'Tirana, Albania',
      focusMapOnProperty: { lat: 41.33, lng: 19.82, address: 'Tirana, Albania', zoom: 12 },
      mobileView: 'map',
    });
  });

  it('shows each card\'s bands, the first three insights and the listing price on request', async () => {
    renderPage();
    await screen.findByText('Tirana');
    const tirana = card('Tirana');
    expect(within(tirana).getByText('cityCard.demandHigh')).toBeInTheDocument();
    expect(within(tirana).getByText('cityCard.investmentExcellent')).toBeInTheDocument();
    expect(within(tirana).getByText('New metro')).toBeInTheDocument();
    expect(within(tirana).queryByText('Fourth')).not.toBeInTheDocument();
    const belgrade = card('Belgrade');
    expect(within(belgrade).getByText('cityCard.demandMedium')).toBeInTheDocument();
    expect(within(belgrade).getByText('cityCard.investmentFair')).toBeInTheDocument();
    expect(within(belgrade).getByText('trends.declining', { exact: false })).toBeInTheDocument();
  });

  it('falls back through the photo sources, then Wikipedia, then a gradient', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ thumbnail: { source: 'https://upload.test/tirana.jpg' } }) });
    vi.stubGlobal('fetch', fetchMock);
    getFeaturedCities.mockResolvedValue([city()]);
    renderPage();
    await screen.findByText('Tirana');
    for (let i = 0; i < 5; i += 1) {
      const img = screen.queryAllByRole('img').find((el) => el.getAttribute('alt') === 'Tirana');
      if (!img || img.getAttribute('src') === 'https://upload.test/tirana.jpg') break;
      fireEvent.error(img);
      await act(async () => {});
    }
    await waitFor(() => {
      const img = screen.getAllByRole('img').find((el) => el.getAttribute('alt') === 'Tirana');
      expect(img).toHaveAttribute('src', 'https://upload.test/tirana.jpg');
    });
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual([
      'https://en.wikipedia.org/api/rest_v1/page/summary/Tirana',
      'https://en.wikipedia.org/api/rest_v1/page/summary/Tirana%2C%20Albania',
    ]);
    vi.unstubAllGlobals();
  });
});
