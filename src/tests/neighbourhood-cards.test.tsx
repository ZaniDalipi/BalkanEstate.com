/**
 * Neighbourhood cards: the Explore Neighbourhoods section laid out like the
 * cities of a country on Explore Cities — a banner of figures with price-band
 * pills over a grid of cards, the map one tab away.
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SuburbData, SuburbEntry } from '../shared/types/suburb.types';
import {
  demandLevel, filterByTier, priceTier, summarizeNeighbourhoods, tierCounts,
} from '../features/cities/utils/neighbourhoodTiers';

// English defaultValues with {{placeholders}} filled, so the test reads what a reader sees.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opt?: string | Record<string, unknown>) => {
      const text = typeof opt === 'string' ? opt : String(opt?.defaultValue ?? key);
      const vars = typeof opt === 'object' && opt ? opt : {};
      return text.replace(/\{\{(\w+)\}\}/g, (_m, name: string) => String(vars[name] ?? ''));
    },
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

const apiRequest = vi.fn();
vi.mock('@/src/shared/api', () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));
vi.mock('../features/cities/components/CitySuburbMap', () => ({
  default: () => <div data-testid="suburb-map" />,
}));

import NeighbourhoodsSection from '../features/cities/components/neighbourhoods/NeighbourhoodsSection';

function suburb(name: string, rank: number, priceVsCityAvg: number, avgPricePerSqm: number, priceGrowthYoY = 4): SuburbEntry {
  return {
    name,
    rank,
    center: { lat: 40.46, lng: 19.49 },
    polygon: { type: 'Polygon', coordinates: [[[19.48, 40.45], [19.5, 40.45], [19.5, 40.47], [19.48, 40.45]]] },
    stats: {
      avgPricePerSqm, priceVsCityAvg, priceGrowthYoY, medianPrice: 90000, rentalYield: 5.2,
      demandScore: 72, listingsCount: 14, daysOnMarket: 41,
      propertyMix: { apartments: 80, houses: 15, commercial: 5 }, highlights: ['Close to the seafront'],
    },
  };
}

const SKELE = suburb('Skelë', 1, 25, 2100, 6);
const LUNGOMARE = suburb('Lungomare', 2, 8, 1800, 5);
const NIVICE = suburb('Nivicë', 3, -20, 1200, -1);
const ALL = [NIVICE, SKELE, LUNGOMARE];

describe('neighbourhood tiers', () => {
  it('bands a neighbourhood by how far it is from the city average', () => {
    expect(priceTier(25)).toBe('premium');
    expect(priceTier(10)).toBe('midrange');
    expect(priceTier(-10)).toBe('midrange');
    expect(priceTier(-11)).toBe('affordable');
  });

  it('filters a band and lists it most expensive first', () => {
    expect(filterByTier(ALL, 'all').map(s => s.name)).toEqual(['Skelë', 'Lungomare', 'Nivicë']);
    expect(filterByTier(ALL, 'affordable').map(s => s.name)).toEqual(['Nivicë']);
    expect(tierCounts(ALL)).toEqual({ all: 3, premium: 1, midrange: 1, affordable: 1 });
  });

  it('sums up prices and growth, ignoring missing prices', () => {
    const missing = suburb('Unknown', 4, 0, 0);
    expect(summarizeNeighbourhoods([...ALL, missing])).toEqual({
      count: 4, priceRange: { min: 1200, max: 2100 }, avgGrowth: 3.5,
    });
    expect(summarizeNeighbourhoods([])).toEqual({ count: 0, priceRange: null, avgGrowth: null });
  });

  it('uses the city cards’ demand levels', () => {
    expect(demandLevel(70)).toBe('high');
    expect(demandLevel(40)).toBe('medium');
    expect(demandLevel(39)).toBe('low');
  });
});

const DATA: SuburbData = {
  city: 'Vlorë', country: 'Albania', countryCode: 'AL', suburbs: ALL,
  cityAvgPricePerSqm: 1650, lastUpdated: '2026-12-01T00:00:00Z', dataSource: 'research',
};

function renderSection(overrides: Partial<React.ComponentProps<typeof NeighbourhoodsSection>> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onViewListings = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <NeighbourhoodsSection
        cityName="Vlorë" city="Vlorë" country="Albania"
        suburbData={DATA} isLoading={false} hasError={false}
        onViewListings={onViewListings}
        {...overrides}
      />
    </QueryClientProvider>,
  );
  return { onViewListings };
}

describe('NeighbourhoodsSection', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    apiRequest.mockReset();
    apiRequest.mockResolvedValue([]);
  });

  it('shows every neighbourhood as a card under the banner, most expensive first', () => {
    renderSection();
    const cards = screen.getAllByRole('article');
    expect(cards.map(c => c.getAttribute('aria-label'))).toEqual(['Skelë', 'Lungomare', 'Nivicë']);
    expect(screen.getByText('€1,200–2,100')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Neighbourhoods/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('filters by price band, with placeholders while the cards change', async () => {
    renderSection();
    fireEvent.click(screen.getByRole('button', { name: 'Affordable (1)' }));
    expect(screen.getByRole('button', { name: 'Affordable (1)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
    expect(screen.getByRole('article', { name: 'Nivicë' })).toBeInTheDocument();
  });

  it('opens a card on the map with its details', async () => {
    renderSection();
    fireEvent.click(screen.getByRole('button', { name: 'Show Skelë on the map' }));
    expect(screen.getByRole('tab', { name: /Interactive Map/ })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByTestId('suburb-map')).toBeInTheDocument();
    expect(screen.getAllByText('Skelë').length).toBeGreaterThan(0);
  });

  it('sends a card’s listings button to the listings', () => {
    const { onViewListings } = renderSection();
    const card = screen.getByRole('article', { name: 'Lungomare' });
    fireEvent.click(within(card).getByRole('button', { name: 'View listings' }));
    expect(onViewListings).toHaveBeenCalledWith(LUNGOMARE);
  });

  it('shows card-shaped placeholders while loading, never an empty state', () => {
    renderSection({ suburbData: undefined, isLoading: true });
    expect(screen.getByRole('status', { name: 'Loading neighbourhoods' })).toBeInTheDocument();
    expect(screen.queryByText(/No neighborhood data/)).not.toBeInTheDocument();
  });
});
