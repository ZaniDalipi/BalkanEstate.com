/**
 * Neighbourhood detail — the page its data is tied to.
 *
 * Neighbourhoods now come from OpenStreetMap; the panel links to the page OSM
 * itself ties to the neighbourhood (Wikipedia, Wikidata, or the OSM object),
 * so a reader can check it.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SuburbDetailPanel from '../features/cities/presentation/components/suburb-detail/SuburbDetailPanel';
import type { SuburbEntry } from '../shared/types/suburb.types';

const suburb = (sourceUrl?: string): SuburbEntry => ({
  name: 'Skelë',
  center: { lat: 40.45, lng: 19.48 },
  polygon: { type: 'Polygon', coordinates: [[[19.47, 40.44], [19.49, 40.44], [19.49, 40.46], [19.47, 40.44]]] },
  stats: {
    avgPricePerSqm: 1500, priceVsCityAvg: 0, priceGrowthYoY: 6, medianPrice: 105000,
    rentalYield: 5.5, demandScore: 68, listingsCount: 25, daysOnMarket: 40,
    propertyMix: { apartments: 60, houses: 30, commercial: 10 }, highlights: [],
  },
  rank: 1,
  sourceUrl,
});

describe('SuburbDetailPanel source link', () => {
  it('links to the neighbourhood page in a new tab', () => {
    render(<SuburbDetailPanel suburb={suburb('https://sq.wikipedia.org/wiki/Skel%C3%AB')} cityAvgPricePerSqm={1500} onClose={() => {}} />);

    const link = screen.getByRole('link', { name: /Wikipedia/ });
    expect(link).toHaveAttribute('href', 'https://sq.wikipedia.org/wiki/Skel%C3%AB');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows no link when there is no source page', () => {
    render(<SuburbDetailPanel suburb={suburb()} cityAvgPricePerSqm={1500} onClose={() => {}} />);

    expect(screen.queryByRole('link', { name: /Wikipedia|Wikidata|OpenStreetMap/ })).toBeNull();
  });
});
