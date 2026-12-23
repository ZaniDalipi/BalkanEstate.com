/**
 * Neighbourhood facts in the detail panel.
 *
 * Sourced facts (OpenStreetMap, and the Wikipedia/Wikidata pages its tags
 * point to) shown under the estimated market stats: placeholders while they
 * load, the facts once they arrive, and a retry when the request fails.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { NeighbourhoodFacts } from '../shared/types/suburb.types';
import {
  factsFor, pickSummary, populationDensity, visibleAmenities,
} from '../features/cities/domain/neighbourhoodFacts';

const apiRequest = vi.fn();
vi.mock('@/src/infrastructure/api', () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

import NeighbourhoodFactsSection from '../features/cities/presentation/components/suburb-detail/neighbourhoodFacts/NeighbourhoodFactsSection';

const skele: NeighbourhoodFacts = {
  name: 'Skelë',
  areaKm2: 1.25,
  areaIsEstimated: true,
  population: 8000,
  populationSource: 'osm',
  amenities: { education: 4, healthcare: 2, groceries: 9, dining: 31, parks: 1, transit: 6, beaches: 2 },
  summaries: [
    { lang: 'en', text: 'Skelë is the port quarter of Vlorë.', url: 'https://en.wikipedia.org/wiki/Skel%C3%AB' },
    { lang: 'sq', text: 'Skela është lagjja e portit.', url: 'https://sq.wikipedia.org/wiki/Skela' },
  ],
  image: { url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/S.jpg/640px-S.jpg', pageUrl: 'https://commons.wikimedia.org/wiki/File:S.jpg' },
  osmUrl: 'https://www.openstreetmap.org/node/7',
};

describe('neighbourhood facts helpers', () => {
  it('picks the summary in the reader’s language, then English', () => {
    expect(pickSummary(skele.summaries, 'sq')?.lang).toBe('sq');
    expect(pickSummary(skele.summaries, 'de-DE')?.lang).toBe('en');
    expect(pickSummary([{ lang: 'sr', text: 't', url: 'u' }], 'me')?.lang).toBe('sr');
    expect(pickSummary([], 'en')).toBeNull();
  });

  it('hides the beach tile in cities without beaches', () => {
    expect(visibleAmenities({ ...skele.amenities!, beaches: 0 }).map(([k]) => k)).not.toContain('beaches');
    expect(visibleAmenities(skele.amenities).map(([k]) => k)).toContain('beaches');
    expect(visibleAmenities(null)).toEqual([]);
  });

  it('computes density only when both numbers are known', () => {
    expect(populationDensity(skele)).toBe(6400);
    expect(populationDensity({ population: null, areaKm2: 2 })).toBeNull();
    expect(populationDensity({ population: 100, areaKm2: 0.01 })).toBeNull();
  });

  it('finds a neighbourhood’s facts by its shared name', () => {
    expect(factsFor([skele], 'Skelë')).toBe(skele);
    expect(factsFor(undefined, 'Skelë')).toBeNull();
  });
});

function renderSection() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NeighbourhoodFactsSection city="Vlore" country="Albania" name="Skelë" />
    </QueryClientProvider>,
  );
}

describe('NeighbourhoodFactsSection', () => {
  beforeEach(() => apiRequest.mockReset());

  it('shows placeholders, then the sourced facts', async () => {
    let resolve!: (v: unknown) => void;
    apiRequest.mockReturnValue(new Promise(r => { resolve = r; }));
    const { container } = renderSection();

    expect(container.querySelectorAll('.animate-shimmer').length).toBeGreaterThan(0);

    resolve({ success: true, facts: [skele] });

    expect(await screen.findByText('8,000')).toBeInTheDocument();
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText(/Skelë is the port quarter/)).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('upload.wikimedia.org'));
    expect(container.querySelectorAll('.animate-shimmer')).toHaveLength(0);
    expect(apiRequest).toHaveBeenCalledWith('/cities/neighbourhood-facts/Vlore/Albania', { requiresAuth: false });
  });

  it('offers a retry when the facts fail to load', async () => {
    apiRequest.mockRejectedValue(new Error('offline'));
    renderSection();

    // The hook retries once before giving up.
    const alert = await screen.findByRole('alert', {}, { timeout: 4000 });
    apiRequest.mockResolvedValue({ success: true, facts: [skele] });
    fireEvent.click(alert.querySelector('button')!);

    await waitFor(() => expect(screen.getByText('8,000')).toBeInTheDocument());
  });

  it('says so when the neighbourhood has no facts', async () => {
    apiRequest.mockResolvedValue({ success: true, facts: [] });
    renderSection();

    expect(await screen.findByText(/noFacts|No sourced facts/)).toBeInTheDocument();
  });
});
