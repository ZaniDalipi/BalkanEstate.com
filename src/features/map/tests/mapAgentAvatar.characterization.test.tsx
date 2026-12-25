/**
 * Characterization of the map's promoted-listings helper before its split:
 * nothing without promoted listings; the hint for 5 s, the hover tooltip;
 * the panel (tier colours, the urgent badge, the stats, the dots and the
 * "+N", the counter), flying to the listing when it opens, Prev/Next (they
 * move the rotation and fly to the next or previous listing, and are off
 * for 1.2 s while flying), View details and the photo (fly, then select),
 * Close; an unknown tier uses the featured look. The map and the context
 * are mocked; timers are fake.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MapAgentAvatarInner as MapAgentAvatar } from '@/src/features/map/presentation/components/markers/MapAgentAvatar';
import type { HighlightedProperty } from '@/src/features/map/presentation/context/HighlightedPropertiesContext';

const ctx = vi.hoisted(() => ({
  highlighted: [] as unknown[],
  index: 0,
  next: vi.fn(),
  prev: vi.fn(),
  flyTo: vi.fn(),
}));
vi.mock('react-leaflet', () => ({ useMap: () => ({ flyTo: ctx.flyTo }) }));
vi.mock('@/src/features/map/presentation/context/HighlightedPropertiesContext', () => ({
  useHighlightedProperties: () => ({
    currentMapFeatured: (ctx.highlighted[ctx.index] ?? null) as HighlightedProperty | null,
    highlightedProperties: ctx.highlighted as HighlightedProperty[],
    navigateToNextFeatured: ctx.next,
    navigateToPrevFeatured: ctx.prev,
    currentFeaturedIndex: ctx.index,
  }),
}));

const listing = (n: number, over: Record<string, unknown> = {}) => ({
  id: `p${n}`, title: `Villa ${n}`, address: `Street ${n}`, price: 250000 + n, country: 'Albania', city: 'Tirana',
  imageUrl: `https://cdn.example.com/p${n}/w640.webp`, beds: 3, baths: 2, livingRooms: 1, sqft: 120,
  lat: 41 + n / 10, lng: 19 + n / 10, promotionTier: 'premium', ...over,
});
const toggle = () => screen.getByText('', { selector: 'button.relative' });
const setup = () => {
  const onPropertySelect = vi.fn();
  return { onPropertySelect, ...render(<MapAgentAvatar onPropertySelect={onPropertySelect} />) };
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => {
  vi.useRealTimers();
  Object.assign(ctx, { highlighted: [], index: 0 });
  ctx.next.mockReset(); ctx.prev.mockReset(); ctx.flyTo.mockReset();
});

describe('MapAgentAvatar (characterization)', () => {
  it('renders nothing without promoted listings', () => {
    expect(setup().container.innerHTML).toBe('');
  });

  it('the hint for 5 s, then the hover tooltip', () => {
    ctx.highlighted = [listing(1), listing(2)];
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.mouseEnter(toggle());
    expect(screen.queryByText('property:map.promotedListings')).toBeNull();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByText('property:map.agentHint')).toBeNull();
    expect(toggle().className).toContain('scale-110');
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.mouseLeave(toggle());
    expect(screen.queryByText('property:map.promotedListings')).toBeNull();
  });

  it('opening the panel flies to the listing; the panel', () => {
    ctx.highlighted = [listing(1, { hasUrgentBadge: true }), listing(2), listing(3), listing(4), listing(5), listing(6)];
    ctx.index = 0;
    const { container } = setup();
    fireEvent.click(toggle());
    expect(ctx.flyTo).toHaveBeenCalledWith([41.1, 19.1], 15, { duration: 1.2, easeLinearity: 0.25 });
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('Prev and Next move the rotation and fly; both are off while flying', () => {
    ctx.highlighted = [listing(1), listing(2), listing(3)];
    setup();
    fireEvent.click(toggle());
    const prev = screen.getByText('property:map.popup.prev').closest('button')!;
    const next = screen.getByText('property:map.popup.next').closest('button')!;
    expect([prev.disabled, next.disabled]).toEqual([true, true]);
    act(() => { vi.advanceTimersByTime(1200); });
    expect([prev.disabled, next.disabled]).toEqual([false, false]);
    fireEvent.click(prev);
    expect(ctx.prev).toHaveBeenCalledTimes(1);
    expect(ctx.flyTo).toHaveBeenLastCalledWith([41.3, 19.3], 15, { duration: 1.2, easeLinearity: 0.25 });
    act(() => { vi.advanceTimersByTime(1200); });
    fireEvent.click(next);
    expect(ctx.next).toHaveBeenCalledTimes(1);
    expect(ctx.flyTo).toHaveBeenLastCalledWith([41.2, 19.2], 15, { duration: 1.2, easeLinearity: 0.25 });
  });

  it('View details and the photo fly, then select; Close hides the panel', () => {
    ctx.highlighted = [listing(1), listing(2)];
    ctx.index = 1;
    const { onPropertySelect, container } = setup();
    fireEvent.click(toggle());
    fireEvent.click(screen.getByText('property:map.popup.viewDetails'));
    expect(onPropertySelect).toHaveBeenLastCalledWith('p2');
    fireEvent.click(container.querySelector('img[width="384"]')!.parentElement!);
    expect(onPropertySelect).toHaveBeenCalledTimes(2);
    expect(ctx.flyTo).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByLabelText('common:ui.mapAgentAvatar.closePanel'));
    expect(screen.queryByText('property:map.popup.viewDetails')).toBeNull();
  });

  it('an unknown tier uses the featured look; no coordinates, no flying', () => {
    ctx.highlighted = [listing(1, { promotionTier: 'gold', lat: 0, lng: 0 })];
    const { container } = setup();
    fireEvent.click(toggle());
    expect(ctx.flyTo).not.toHaveBeenCalled();
    expect(container.querySelector('.animate-fade-in')!.getAttribute('style')).toMatchSnapshot();
    expect(screen.getByText('Featured')).toBeTruthy();
  });
});
