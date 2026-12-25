/**
 * Characterization of the Leaflet property markers before their split: the
 * marker icons (dot when zoomed out, price pill when in, villa, promoted
 * tiers, urgent, sold, rentals, night, hover, the open-house tag), the
 * injected marker styles, the layer (stacked homes fanned out, promoted on
 * top, the fly-in after the splash, the zoom followed), both popups (the
 * promoted one with its photo carousel) and the legend.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

const fake = vi.hoisted(() => ({
  zoom: 14,
  zoomend: undefined as undefined | (() => void),
  progressive: [] as unknown[],
}));
vi.mock('react-leaflet', async () => {
  const R = await import('react');
  type P = Record<string, unknown> & { children?: React.ReactNode };
  return {
    useMap: () => ({ getZoom: () => fake.zoom }),
    useMapEvents: (h: { zoomend?: () => void }) => { fake.zoomend = h.zoomend; return null; },
    Marker: ({ position, icon, zIndexOffset, children }: P) => {
      const o = (icon as { options: Record<string, unknown> }).options;
      return R.createElement('div', {
        'data-kind': 'marker',
        'data-position': JSON.stringify(position),
        'data-z': String(zIndexOffset),
        'data-icon': JSON.stringify({ className: o.className, iconSize: o.iconSize, iconAnchor: o.iconAnchor, popupAnchor: o.popupAnchor }),
        'data-html': String(o.html),
      }, children);
    },
    Popup: ({ children, ...props }: P) => R.createElement('div', { 'data-kind': 'popup', 'data-props': JSON.stringify(props) }, children),
  };
});
vi.mock('@/src/shared/hooks/useProgressiveList', () => ({
  useProgressiveList: (list: unknown[], opts: unknown) => { fake.progressive.push(opts); return list; },
}));
vi.mock('@/src/shared/illustrations', () => ({
  SoftIcon: ({ name, className }: { name: string; className?: string }) => <i data-icon={name} className={className} />,
}));
vi.mock('react-i18next', () => ({
  initReactI18next: { type: '3rdParty', init: vi.fn() },
  useTranslation: () => ({ t: (k: string, d?: unknown) => (typeof d === 'string' ? `${k}|${d}` : k) }),
}));

import {
  getMarkerIcon, Markers, HighlightedPropertyMarkers, Legend,
} from '@/src/features/map/presentation/components/markers/MapPropertyMarker';

const NOW = new Date('2026-06-10T09:00:00Z').getTime();
const DAY = 86_400_000;
const base = {
  title: 'Sea view apartment', address: 'Obala 4', city: 'Budva', country: 'Montenegro',
  beds: 2, baths: 1, sqft: 74, listingType: 'sale', images: [], imageUrl: 'https://img.test/a.jpg',
};
const homes = [
  { ...base, id: 'p1', price: 250000, propertyType: 'apartment', lat: 42.28, lng: 18.84 },
  { ...base, id: 'p2', price: 800, listingType: 'rent', rentPeriod: 'monthly', propertyType: 'house', lat: 42.29, lng: 18.85,
    isPromoted: true, promotionTier: 'premium', promotionEndDate: NOW + 5 * DAY,
    images: ['https://img.test/1.jpg', 'https://img.test/2.jpg', { url: 'https://img.test/3.jpg' }, 'https://img.test/4.jpg'] },
  { ...base, id: 'p3', price: 1200000, propertyType: 'luxury-villa', lat: 42.3, lng: 18.86 },
  { ...base, id: 'p4', price: 90000, propertyType: 'land', status: 'sold', lat: 42.31, lng: 18.87 },
  { ...base, id: 'p5', price: 175000, originalPrice: 200000, propertyType: 'commercial', hasUrgentBadge: true, lat: 42.32, lng: 18.88,
    nextOpenHouse: { startsAt: new Date(NOW + DAY).toISOString(), endsAt: new Date(NOW + DAY + 7_200_000).toISOString() } },
  { ...base, id: 'p6', price: 260000, propertyType: 'apartment', lat: 42.28, lng: 18.84 },
  { ...base, id: 'p7', price: 99, propertyType: 'apartment', lat: 200, lng: 18.84 },
  { ...base, id: 'p8', price: 60, listingType: 'rent', rentPeriod: 'daily', propertyType: 'apartment', lat: 42.33, lng: 18.89,
    isPromoted: true, promotionTier: 'highlight', promotionEndDate: NOW + DAY },
] as unknown as Property[];

const iconOf = (p: Property, zoom: number, hover = false, night = false) => {
  const o = getMarkerIcon(p, zoom, hover, night).options;
  return { className: o.className, iconSize: o.iconSize, iconAnchor: o.iconAnchor, popupAnchor: o.popupAnchor, html: o.html };
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  fake.zoom = 14;
  fake.progressive = [];
  delete (window as Window & { __balkanestateSplashDone?: number }).__balkanestateSplashDone;
});
afterEach(() => { vi.useRealTimers(); });

describe('MapPropertyMarker (characterization)', () => {
  it('injects its marker styles once', () => {
    const styles = document.head.querySelectorAll('#map-marker-animations');
    expect(styles).toHaveLength(1);
    expect(styles[0].textContent).toMatchSnapshot();
  });

  it.each([9, 11, 12, 15, 17])('icons at zoom %i', (zoom) => {
    expect(homes.slice(0, 6).concat(homes[7]).map((p) => iconOf(p, zoom))).toMatchSnapshot();
  });

  it('icons hovered and at night', () => {
    expect([iconOf(homes[0], 10, true), iconOf(homes[0], 14, true), iconOf(homes[1], 10, false, true), iconOf(homes[1], 14, true, true), iconOf(homes[2], 14, false, true), iconOf(homes[3], 14, false, true)]).toMatchSnapshot();
  });

  it('the layer: every home with valid coordinates, stacked ones fanned out, promoted on top, popups', () => {
    const onPopupClick = vi.fn();
    const { container } = render(<Markers properties={homes} onPopupClick={onPopupClick} hoveredPropertyId="p3" />);
    expect(fake.progressive[0]).toEqual({ initial: 24, chunk: 40 });
    const markers = container.querySelectorAll('[data-kind="marker"]');
    expect(markers).toHaveLength(7);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(container.querySelectorAll('[data-kind="popup"] > div')[0]);
    expect(onPopupClick).toHaveBeenCalledWith('p1');
  });

  it('night popups and following the zoom', () => {
    const { container } = render(<Markers properties={homes.slice(0, 2)} onPopupClick={() => {}} isNightMode />);
    expect(Array.from(container.querySelectorAll('[data-kind="popup"]')).map((n) => n.getAttribute('data-props'))).toMatchSnapshot();
    const before = container.querySelector('[data-kind="marker"]')?.getAttribute('data-html');
    fake.zoom = 9;
    act(() => { fake.zoomend?.(); });
    expect(container.querySelector('[data-kind="marker"]')?.getAttribute('data-html')).not.toBe(before);
  });

  it('flies the markers in after the splash, then drops the wrapper', () => {
    (window as Window & { __balkanestateSplashDone?: number }).__balkanestateSplashDone = NOW - 1000;
    const { container } = render(<Markers properties={homes.slice(0, 3)} onPopupClick={() => {}} />);
    const htmls = () => Array.from(container.querySelectorAll('[data-kind="marker"]')).map((n) => n.getAttribute('data-html') ?? '');
    expect(htmls().map((h) => h.slice(0, 120))).toMatchSnapshot();
    act(() => { vi.advanceTimersByTime(3500); });
    expect(htmls().every((h) => !h.includes('marker-entrance-fly'))).toBe(true);
    expect((window as Window & { __balkanestateSplashDone?: number }).__balkanestateSplashDone).toBeUndefined();
  });

  it('a splash long ago does not animate', () => {
    (window as Window & { __balkanestateSplashDone?: number }).__balkanestateSplashDone = NOW - 6000;
    const { container } = render(<Markers properties={homes.slice(0, 1)} onPopupClick={() => {}} />);
    expect(container.querySelector('[data-kind="marker"]')?.getAttribute('data-html')).not.toContain('marker-entrance-fly');
  });

  it('the promoted popup steps through three photos, by hand and every 2.5 s', () => {
    const onPopupClick = vi.fn();
    const { container } = render(<Markers properties={[homes[1]]} onPopupClick={onPopupClick} />);
    const popup = container.querySelector('[data-kind="popup"]') as HTMLElement;
    // The photo on show is the one whose wrapper is fully opaque.
    const shown = () => Array.from(popup.querySelectorAll('img')).map((i) => `${i.getAttribute('src')}:${i.parentElement?.className.includes('opacity-100')}`);
    const first = shown();
    const buttons = popup.querySelectorAll('button');
    fireEvent.click(buttons[1]);
    const second = shown();
    expect(second).not.toEqual(first);
    fireEvent.click(buttons[0]);
    expect(shown()).toEqual(first);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(shown()).toEqual(second);
    expect(onPopupClick).not.toHaveBeenCalled();
    fireEvent.error(popup.querySelectorAll('img')[0]);
    expect(popup.innerHTML).toMatchSnapshot();
  });

  it('the plain popup shows the type, price and specs; its button opens the listing once', () => {
    const onPopupClick = vi.fn();
    const { container } = render(<Markers properties={[homes[4]]} onPopupClick={onPopupClick} />);
    const popup = container.querySelector('[data-kind="popup"]') as HTMLElement;
    fireEvent.click(popup.querySelector('button')!);
    expect(onPopupClick).toHaveBeenCalledTimes(1);
    expect(onPopupClick).toHaveBeenCalledWith('p5');
  });

  it('legend by day and night; the highlighted markers draw nothing', () => {
    expect(render(<Legend />).container.innerHTML).toMatchSnapshot('day');
    expect(render(<Legend isNightMode />).container.innerHTML).toMatchSnapshot('night');
    expect(render(<HighlightedPropertyMarkers onPopupClick={() => {}} />).container.innerHTML).toBe('');
  });
});
