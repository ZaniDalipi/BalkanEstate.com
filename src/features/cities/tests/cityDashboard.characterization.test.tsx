/**
 * Characterization of the city dashboard (/explore-cities/:city/:country)
 * before it is split: the requests it makes, the figures it derives, the
 * price toggles, the neighbourhood list/map hand-off and the two ways to the
 * search page. Requests are answered through a mocked `apiRequest`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CityMarketData } from '@/src/shared/types';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';

const apiRequest = vi.fn();
const updateSearchPageState = vi.fn();
const navigate = vi.fn();
const searchLocation = vi.fn();
const findPlace = vi.fn();
const openUnfilteredSearch = vi.fn();

vi.mock('@/src/infrastructure/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/infrastructure/api')>()),
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: {}, dispatch: vi.fn(), updateSearchPageState }),
}));
vi.mock('@/src/app/router/navigation', () => ({
  navigate: (...args: unknown[]) => navigate(...args),
}));
vi.mock('@/src/infrastructure/geo/osmService', () => ({
  searchLocation: (...args: unknown[]) => searchLocation(...args),
}));
vi.mock('@/src/features/search', () => ({
  findPlace: (...args: unknown[]) => findPlace(...args),
  openUnfilteredSearch: (...args: unknown[]) => openUnfilteredSearch(...args),
  // The search page's view state moved from AppContext into the search feature.
  updateSearchPageState: (...args: unknown[]) => updateSearchPageState(...args),
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => <footer /> }));
vi.mock('@/src/shared/components/seo', () => ({
  SEO: (props: { title: string; noindex?: boolean }) => (
    <meta data-testid="seo" data-title={props.title} data-noindex={String(!!props.noindex)} />
  ),
}));
vi.mock('@/src/features/cities/presentation/components/suburb-map/CitySuburbMap', () => ({
  default: (props: { suburbs: SuburbEntry[]; onSuburbSelect: (s: SuburbEntry) => void }) => (
    <div data-testid="suburb-map">
      {props.suburbs.map((s) => (
        <button key={s.name} onClick={() => props.onSuburbSelect(s)}>
          map:{s.name}
        </button>
      ))}
    </div>
  ),
}));

import CityDashboard from '@/src/features/cities/presentation/pages/CityDashboard';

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
  topNeighborhoods: ['Blloku', 'Komuna e Parisit'],
  marketTrend: 'rising',
  highlights: ['Strong demand'],
  lastUpdated: '2026-09-01T00:00:00.000Z',
  dataSource: 'gemini',
  featured: true,
  displayOrder: 0,
  ...overrides,
});

const suburb = (name: string, rank: number, priceVsCityAvg: number): SuburbEntry => ({
  name,
  center: { lat: 41.32, lng: 19.82 },
  polygon: { type: 'Polygon', coordinates: [[[19.8, 41.3], [19.84, 41.3], [19.84, 41.34], [19.8, 41.34]]] },
  rank,
  stats: {
    avgPricePerSqm: 3100,
    priceVsCityAvg,
    priceGrowthYoY: 7,
    medianPrice: 200000,
    rentalYield: 5,
    demandScore: 88,
    listingsCount: 30,
    daysOnMarket: 30,
    propertyMix: { apartments: 80, houses: 10, commercial: 10 },
    highlights: [],
  },
});

const notFound = () => Object.assign(new Error('Not found'), { statusCode: 404 });

interface Answers {
  market?: CityMarketData | Error;
  history?: unknown;
}

function answer({ market = city(), history = notFound() }: Answers = {}) {
  apiRequest.mockImplementation(async (url: string) => {
    if (url.startsWith('/cities/market-data/')) {
      if (market instanceof Error) throw market;
      return { data: market };
    }
    if (url.startsWith('/cities/country/')) {
      return {
        cities: [
          city(),
          city({ _id: 'c2', city: 'Durres', avgPricePerSqm: 1800, priceGrowthYoY: 6, demandScore: 55, rentalYield: 6.1 }),
        ],
      };
    }
    if (url.startsWith('/cities/suburbs/')) {
      return {
        source: 'research',
        suburbs: {
          city: 'Tirana',
          country: 'Albania',
          countryCode: 'AL',
          suburbs: [suburb('Blloku', 1, 29), suburb('Kombinat', 2, -12)],
          cityAvgPricePerSqm: 2400,
          lastUpdated: '2026-09-01T00:00:00.000Z',
          dataSource: 'research',
        },
      };
    }
    if (url.startsWith('/cities/history/')) {
      if (history instanceof Error) throw history;
      return history;
    }
    if (url.startsWith('/cities/economic/')) throw notFound();
    if (url.startsWith('/cities/images/')) return { images: [] };
    if (url.startsWith('/cities/geodata/')) return { success: true, data: { type: 'FeatureCollection', features: [] } };
    if (url.startsWith('/cities/neighbourhood-facts/')) return { success: true, facts: [] };
    throw new Error(`unexpected request ${url}`);
  });
}

function renderDashboard(path = '/explore-cities/Tirana/Albania') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/explore-cities/:city/:country" element={<CityDashboard />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const requested = () => apiRequest.mock.calls.map((c) => c[0] as string);

describe('CityDashboard (characterization)', () => {
  beforeEach(() => {
    apiRequest.mockReset();
    updateSearchPageState.mockReset();
    navigate.mockReset();
    searchLocation.mockReset().mockResolvedValue([]);
    findPlace.mockReset().mockReturnValue({ lat: 41.33, lng: 19.82 });
    openUnfilteredSearch.mockReset();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  });

  it('asks for the city, its country, neighbourhoods, photos, shapes, history and economy, without a token', async () => {
    answer();
    renderDashboard('/explore-cities/Tirana/Albania');
    await screen.findByRole('heading', { level: 1, name: 'Tirana' });
    await waitFor(() => expect(requested()).toEqual(expect.arrayContaining([
      '/cities/market-data/Tirana/Albania',
      '/cities/country/Albania',
      '/cities/suburbs/Tirana/Albania',
      '/cities/images/Tirana/Albania',
      '/cities/history/Tirana/Albania',
      '/cities/economic/Albania',
      '/cities/geodata/Tirana/Albania',
    ])));
    for (const call of apiRequest.mock.calls) expect(call[1]).toEqual({ requiresAuth: false });
  });

  it('shows a not-found card that leads back to explore cities', async () => {
    answer({ market: notFound() });
    renderDashboard();
    expect(await screen.findByText('dashboard.notFound')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'dashboard.backToExplore' }));
    expect(navigate).toHaveBeenCalledWith('/explore-cities');
  });

  it('derives the health score, price estimates, budgets and rental income from the city figures', async () => {
    answer();
    renderDashboard();
    await screen.findByRole('heading', { level: 1, name: 'Tirana' });
    // 82*.3 + 78*.3 + 54*.2 + 95*.2 = 77.8 → 78
    expect(screen.getAllByText('78').length).toBeGreaterThan(0);
    expect(screen.getByText('dashboard.healthExcellent')).toBeInTheDocument();
    expect(screen.getByText('€96,000')).toBeInTheDocument(); // studio 40 m² × 2,400
    expect(screen.getByText('€288,000')).toBeInTheDocument(); // 120 m² × 2,400
    expect(screen.getByText('21 m²')).toBeInTheDocument(); // €50k / 2,400
    expect(screen.getByText('104 m²')).toBeInTheDocument(); // €250k / 2,400
    expect(screen.getByText('€2,700')).toBeInTheDocument(); // €50k × 5.4 %
    expect(screen.getByText('€225')).toBeInTheDocument(); // monthly
    expect(screen.getAllByText('+9%').length).toBeGreaterThan(0);
    expect(screen.getByText('€2,400')).toBeInTheDocument();
  });

  it('keeps a page with few listings out of the index', async () => {
    answer({ market: city({ listingsCount: 2 }) });
    renderDashboard();
    await screen.findByRole('heading', { level: 1, name: 'Tirana' });
    expect(screen.getByTestId('seo')).toHaveAttribute('data-noindex', 'true');
  });

  it('switches the price card between the AI estimate, listings and the official BIS figure', async () => {
    answer({
      market: city({ listingAvgPricePerSqm: 2650 }),
      history: {
        city: 'Tirana',
        country: 'Albania',
        dataSource: 'bis',
        fredUrl: 'https://data.bis.org/series',
        history: [
          { period: '2025-Q1', pricePerSqm: 2000 },
          { period: '2025-Q2', pricePerSqm: 2050 },
          { period: '2025-Q3', pricePerSqm: 2100 },
          { period: '2025-Q4', pricePerSqm: 2150 },
          { period: '2026-Q1', pricePerSqm: 2200 },
        ],
      },
    });
    renderDashboard();
    await screen.findByRole('heading', { level: 1, name: 'Tirana' });
    const priceCard = () => screen.getByRole('button', { name: 'AI' }).closest('.shadow-md') as HTMLElement;
    fireEvent.click(screen.getByRole('button', { name: 'exploreCities:ui.cityDashboard.listings' }));
    expect(within(priceCard()).getByText('€2,650')).toBeInTheDocument();
    const official = await screen.findAllByRole('button', { name: 'exploreCities:ui.cityDashboard.official' });
    fireEvent.click(official[0]);
    expect(within(priceCard()).getByText('€2,200')).toBeInTheDocument();
    expect(screen.getByText('BIS: +10%')).toBeInTheDocument();
    expect(screen.getByText('exploreCities:ui.cityDashboard.officialReference')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'AI' }));
    expect(within(priceCard()).getByText('€2,400')).toBeInTheDocument();
  });

  it('lists the neighbourhoods and opens one on the map with its detail panel', async () => {
    answer();
    renderDashboard();
    await screen.findByTestId('suburb-map');
    fireEvent.click(screen.getByRole('button', { name: 'exploreCities:ui.cityDashboard.listView' }));
    expect(screen.queryByTestId('suburb-map')).not.toBeInTheDocument();
    expect(screen.getByText('+29%', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('-12%', { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Kombinat/ }));
    expect(await screen.findByTestId('suburb-map')).toBeInTheDocument();
    expect(screen.getAllByText('Kombinat').length).toBeGreaterThan(0);
  });

  it('opens the search on a neighbourhood with its polygon bounds and zoom 15', async () => {
    answer();
    renderDashboard();
    fireEvent.click(await screen.findByRole('button', { name: 'map:Blloku' }));
    fireEvent.click(await screen.findByRole('button', { name: /suburbDetailPanel\.viewListingsIn Blloku/ }));
    expect(updateSearchPageState).toHaveBeenCalledWith({
      searchBoxText: 'Blloku, Tirana, Albania',
      focusMapOnProperty: { lat: 41.32, lng: 19.82, address: 'Blloku, Tirana, Albania', zoom: 15 },
      mobileView: 'map',
    });
    expect(openUnfilteredSearch).toHaveBeenCalledWith(JSON.stringify({
      _southWest: { lat: 41.3, lng: 19.8 },
      _northEast: { lat: 41.34, lng: 19.84 },
    }));
  });

  it('opens the search on a known city without the geocoder', async () => {
    answer();
    renderDashboard();
    await screen.findByRole('heading', { level: 1, name: 'Tirana' });
    fireEvent.click(screen.getByRole('button', { name: /dashboard.viewListingsInCity/ }));
    await waitFor(() => expect(openUnfilteredSearch).toHaveBeenCalledWith(null));
    expect(searchLocation).not.toHaveBeenCalled();
    expect(findPlace).toHaveBeenCalledWith('Tirana', 'Albania');
    expect(updateSearchPageState).toHaveBeenCalledWith({
      searchBoxText: 'Tirana, Albania',
      focusMapOnProperty: { lat: 41.33, lng: 19.82, address: 'Tirana, Albania', zoom: 12 },
      mobileView: 'map',
    });
  });

  it('geocodes a city the catalogue lacks and passes its bounding box on', async () => {
    answer();
    findPlace.mockReturnValue(undefined);
    searchLocation.mockResolvedValue([{ lat: '41.3', lon: '19.8', boundingbox: ['41.2', '41.4', '19.7', '19.9'] }]);
    renderDashboard();
    await screen.findByRole('heading', { level: 1, name: 'Tirana' });
    fireEvent.click(screen.getByRole('button', { name: /dashboard.viewListingsInCity/ }));
    await waitFor(() => expect(openUnfilteredSearch).toHaveBeenCalled());
    expect(searchLocation).toHaveBeenCalledWith('Tirana, Albania');
    expect(openUnfilteredSearch).toHaveBeenCalledWith(JSON.stringify({
      _southWest: { lat: 41.2, lng: 19.7 },
      _northEast: { lat: 41.4, lng: 19.9 },
    }));
    expect(updateSearchPageState.mock.calls[0][0].focusMapOnProperty).toEqual({
      lat: 41.3, lng: 19.8, address: 'Tirana, Albania', zoom: 12,
    });
  });

  it('compares the cities of the country and links to the others', async () => {
    answer();
    renderDashboard();
    await screen.findByText('dashboard.countryComparison');
    expect(screen.getByText('€1,800/m²')).toBeInTheDocument();
    const other = screen.getByRole('button', { name: /Durres/ });
    expect(within(other).getByText('55/100')).toBeInTheDocument();
    fireEvent.click(other);
    expect(navigate).toHaveBeenCalledWith('/explore-cities/Durres/Albania');
  });
});
