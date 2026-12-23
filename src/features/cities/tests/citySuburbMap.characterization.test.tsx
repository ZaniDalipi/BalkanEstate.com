/**
 * Characterization of the neighbourhood map before it is split. react-leaflet
 * is replaced by stand-ins that keep the GeoJSON layer's props, so the test
 * can read the styles, labels and click wiring the map hands to Leaflet.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import type { GeoJSONFeatureCollection } from '@/src/features/cities/data/suburbApi';

interface CapturedFeature {
  properties: Record<string, unknown>;
  geometry: { type: string; coordinates: unknown };
}
interface Captured {
  data: { features: CapturedFeature[] };
  style: (f: CapturedFeature) => Record<string, unknown>;
  onEachFeature: (f: CapturedFeature, layer: FakeLayer) => void;
}
const geoLayers: Captured[] = [];

vi.mock('leaflet/dist/leaflet.css', () => ({}));
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  GeoJSON: (props: Captured) => {
    geoLayers.push(props);
    return null;
  },
  useMap: () => ({ fitBounds: vi.fn() }),
}));

import CitySuburbMap from '@/src/features/cities/presentation/components/suburb-map/CitySuburbMap';

class FakeLayer {
  tooltip = '';
  handlers: Record<string, (e: unknown) => void> = {};
  bindTooltip(html: string) { this.tooltip = html; }
  on(event: string, fn: (e: unknown) => void) { this.handlers[event] = fn; }
}

const square = (lng: number, lat: number, d = 0.01): number[][][] => [[
  [lng - d, lat - d], [lng + d, lat - d], [lng + d, lat + d], [lng - d, lat + d], [lng - d, lat - d],
]];

const suburb = (name: string, lat: number, lng: number, price: number, nameLocal?: string): SuburbEntry => ({
  name,
  ...(nameLocal ? { nameLocal } : {}),
  center: { lat, lng },
  polygon: { type: 'Polygon', coordinates: square(lng, lat) },
  rank: 1,
  stats: {
    avgPricePerSqm: price, priceVsCityAvg: 0, priceGrowthYoY: 5, medianPrice: 100000, rentalYield: 5,
    demandScore: 60, listingsCount: 10, daysOnMarket: 30,
    propertyMix: { apartments: 1, houses: 0, commercial: 0 }, highlights: [],
  },
});

const suburbs = [
  suburb('Center', 44.8, 20.46, 3000, 'Centar'),
  suburb('Center East', 44.81, 20.5, 2500),
  suburb('Zemun', 44.85, 20.4, 2000),
];

const geo = (features: Array<{ name: string; name_en?: string | null; lng: number; lat: number; approximate?: boolean }>) =>
  ({
    type: 'FeatureCollection',
    features: features.map((f, i) => ({
      type: 'Feature',
      id: i,
      geometry: { type: 'Polygon', coordinates: square(f.lng, f.lat, 0.02) },
      properties: { name: f.name, name_en: f.name_en ?? null, ...(f.approximate ? { approximate: true } : {}) },
    })),
  }) as unknown as GeoJSONFeatureCollection;

const last = () => geoLayers.filter(Boolean)[geoLayers.filter(Boolean).length - 1];

function renderMap(props: Partial<React.ComponentProps<typeof CitySuburbMap>> = {}) {
  const onSuburbSelect = vi.fn();
  render(
    <CitySuburbMap
      suburbs={suburbs}
      cityAvgPricePerSqm={2500}
      selectedSuburb={null}
      onSuburbSelect={onSuburbSelect}
      {...props}
    />,
  );
  return { onSuburbSelect };
}

describe('CitySuburbMap (characterization)', () => {
  beforeEach(() => {
    geoLayers.length = 0;
  });

  it('says so when there are no neighbourhoods', () => {
    render(<CitySuburbMap suburbs={[]} cityAvgPricePerSqm={0} selectedSuburb={null} onSuburbSelect={vi.fn()} />);
    expect(screen.getByText('exploreCities:ui.citySuburbMap.noSuburbDataAvailable')).toBeInTheDocument();
    expect(screen.queryByTestId('map')).not.toBeInTheDocument();
  });

  it('partitions the city itself when the backend has no shapes', () => {
    renderMap();
    expect(screen.getByText('exploreCities:ui.citySuburbMap.approxDistricts')).toBeInTheDocument();
    expect(screen.getByText('exploreCities:ui.citySuburbMap.approxDistricts2')).toBeInTheDocument();
    const layer = last();
    expect(layer.data.features).toHaveLength(3);
    expect(layer.style(layer.data.features[0])).toEqual({
      fillColor: '#e05c5c', fillOpacity: 0.6, color: 'rgba(255,255,255,0.9)', weight: 1.5, opacity: 1,
    });
    expect(layer.style(layer.data.features[1]).fillColor).toBe('#e8773a');
    const fake = new FakeLayer();
    layer.onEachFeature(layer.data.features[2], fake);
    expect(fake.tooltip).toBe('<div class="mlabel-name">Zemun</div><div class="mlabel-price">€2,000/m²</div>');
  });

  it('selects the neighbourhood a district stands for', () => {
    const { onSuburbSelect } = renderMap();
    const layer = last();
    const fake = new FakeLayer();
    layer.onEachFeature(layer.data.features[1], fake);
    fake.handlers.click({});
    expect(onSuburbSelect).toHaveBeenCalledWith(suburbs[1]);
  });

  it('matches OSM shapes by exact name before a loose one, then by the centre inside the shape', () => {
    renderMap({
      geoData: geo([
        { name: 'Centar', name_en: null, lng: 20.46, lat: 44.8 },
        { name: 'center east', lng: 20.5, lat: 44.81 },
        { name: 'Unknown place', lng: 20.4, lat: 44.85 },
        { name: 'Far away', lng: 21, lat: 45, approximate: true },
      ]),
    });
    expect(screen.getByText('exploreCities:ui.citySuburbMap.osmNeighbourhoods')).toBeInTheDocument();
    expect(screen.getByText('exploreCities:ui.citySuburbMap.dashedEdgesEstimated')).toBeInTheDocument();
    const props = last().data.features.map((f) => f.properties);
    expect(props.map((p) => p.suburbName)).toEqual(['Center', 'Center East', 'Zemun', null]);
    expect(props.map((p) => p.pricePerSqm)).toEqual([3000, 2500, 2000, null]);
    expect(props[3].approximate).toBe(true);
    expect(last().style(last().data.features[3]).dashArray).toBe('5 4');
    expect(last().style(last().data.features[0]).dashArray).toBeUndefined();
  });

  it('labels an unmatched shape with its own name and selects nothing on click', () => {
    const { onSuburbSelect } = renderMap({ geoData: geo([{ name: 'Novi Beograd', name_en: 'New Belgrade', lng: 30, lat: 50 }]) });
    expect(screen.getByText('exploreCities:ui.citySuburbMap.osmBoundaries')).toBeInTheDocument();
    const fake = new FakeLayer();
    last().onEachFeature(last().data.features[0], fake);
    expect(fake.tooltip).toBe('<div class="mlabel-name">Novi Beograd</div>');
    fake.handlers.click({});
    expect(onSuburbSelect).toHaveBeenCalledWith(null);
  });

  it('pairs a shape whose own name has no Latin letters with the first neighbourhood (open item)', () => {
    // normalizeForMatch strips every letter outside a-z, so a Cyrillic or Greek
    // name becomes '', and '' is contained in every neighbourhood name.
    renderMap({ geoData: geo([{ name: 'Нови Београд', name_en: 'New Belgrade', lng: 30, lat: 50 }]) });
    expect(last().data.features[0].properties.suburbName).toBe('Center');
  });

  it('outlines the selected shape and shows its price badge', () => {
    renderMap({ selectedSuburb: suburbs[0], geoData: geo([{ name: 'Center', lng: 20.46, lat: 44.8 }]) });
    expect(last().style(last().data.features[0])).toEqual({
      fillColor: '#e05c5c', fillOpacity: 0.92, color: '#1a1a1a', weight: 3, dashArray: undefined, opacity: 1,
    });
    expect(screen.getByText('€3,000/m²')).toBeInTheDocument();
  });

  it('switches to a price heat scale with the official figure for every area', () => {
    renderMap({ officialAvgPrice: 2200, officialSource: 'BIS' });
    expect(screen.queryByText('€/m² — BIS')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'BIS' }));
    expect(screen.getByText('€/m² — BIS')).toBeInTheDocument();
    // min = min(2200 ×3, 2500×0.7) = 1750, max = max(2200, 2500×1.3) = 3250
    expect(screen.getByText('€1,750')).toBeInTheDocument();
    expect(screen.getByText('€3,250')).toBeInTheDocument();
    const fill = last().style(last().data.features[0]).fillColor;
    // t = 450/1500 = 0.3 → between low and mid at 0.6
    expect(fill).toBe('#f5ac71');
    fireEvent.click(screen.getByRole('button', { name: 'exploreCities:ui.citySuburbMap.estimate' }));
    expect(last().style(last().data.features[0]).fillColor).toBe('#e05c5c');
  });

  it('greys out shapes with no price in the official mode', () => {
    renderMap({ officialAvgPrice: 2200, geoData: geo([{ name: 'Nowhere', lng: 30, lat: 50 }]) });
    fireEvent.click(screen.getByRole('button', { name: 'BIS' }));
    expect(last().style(last().data.features[0]).fillColor).toBe('#d9d9d9');
    expect(screen.getByText('exploreCities:ui.citySuburbMap.noData')).toBeInTheDocument();
  });

  it('restores a shape after hover', () => {
    renderMap({ geoData: geo([{ name: 'Center', lng: 20.46, lat: 44.8 }]) });
    const fake = new FakeLayer();
    last().onEachFeature(last().data.features[0], fake);
    const target = { setStyle: vi.fn() };
    fake.handlers.mouseover({ target });
    expect(target.setStyle).toHaveBeenLastCalledWith({ fillOpacity: 0.95, weight: 3, color: '#1a1a1a' });
    fake.handlers.mouseout({ target });
    expect(target.setStyle).toHaveBeenLastCalledWith({
      fillColor: '#e05c5c', fillOpacity: 0.7, color: 'rgba(255,255,255,0.85)', weight: 1.5,
    });
  });
});
