/**
 * Characterization of the home page's stacked listing cards before their
 * split: the header (default or given texts, View all), up to six cards
 * with their colours and the bottom room for the deepest one; per card the
 * badges (sale or rent, promoted, new this week), the price (negotiable or
 * none, a discount, per month, USD), the title or address, the place, the
 * description, the stats by type (beds and baths, spaces and parking type,
 * offices and open plan; blanks left out) and built or expected year; the
 * desktop and phone layouts; clicks and the hover styles. gsap is mocked;
 * only Date is faked.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { create: vi.fn(() => ({ kill: vi.fn() })) } }));
vi.mock('gsap', () => ({ gsap: { registerPlugin: vi.fn(), set: vi.fn(), utils: { interpolate: vi.fn() } } }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? `${key}|${fallback}` : key) }),
}));

import { StackedCards } from '@/src/features/home/presentation/components/effects/glass-cards';

const NOW = new Date('2024-06-21T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;
const base = { address: 'Rruga 1', city: 'Vlorë', country: 'Albania', imageUrl: 'https://cdn.example.com/p/w800.webp' };
const sale = {
  ...base, id: 's1', title: 'Sea view flat', price: 120000, currency: 'USD', listingType: 'sale' as const, propertyType: 'apartment',
  beds: 2, baths: 1, sqft: 80, yearBuilt: 2015, description: 'Bright flat near the beach.', isPromoted: true, promotionTier: 'premium',
  hasDiscount: true, originalPrice: 135000, createdAt: NOW - 2 * DAY,
};
const rent = {
  ...base, id: 'r1', price: 900, listingType: 'rent' as const, propertyType: 'house', beds: 3, baths: 0, sqft: 150,
  constructionStatus: 'under-construction', expectedCompletionYear: 2027, isPromoted: true, promotionTier: 'standard', createdAt: NOW - 10 * DAY,
};
const garage = { ...base, id: 'g1', price: 30000, isNegotiable: true, propertyType: 'garage', sqft: 0, parking: 2, parkingType: 'underground' };
const shop = { ...base, id: 'c1', price: 0, propertyType: 'commercial', sqft: 200, offices: 3, openPlanArea: 120 };

const setWidth = (w: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: w });
const view = (props: Partial<React.ComponentProps<typeof StackedCards>> = {}) => {
  const onPropertyClick = vi.fn();
  const r = render(<StackedCards properties={[sale, rent, garage, shop] as never} onPropertyClick={onPropertyClick} {...props} />);
  return { onPropertyClick, ...r };
};

beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ['Date'] }); setWidth(1280); });
afterEach(() => { vi.useRealTimers(); });

describe('StackedCards (characterization)', () => {
  it('nothing without listings', () => {
    expect(view({ properties: [] }).container.innerHTML).toBe('');
  });

  it('desktop: the header and four cards', () => {
    expect(view().container.innerHTML).toMatchSnapshot();
  });

  it('phone layout', () => {
    setWidth(375);
    expect(view({ properties: [sale] as never }).container.innerHTML).toMatchSnapshot();
  });

  it('given texts, View all, at most six cards, clicks and hovers', () => {
    const onViewAll = vi.fn();
    const many = Array.from({ length: 7 }, (_, i) => ({ ...shop, id: `m${i}`, title: `Shop ${i}` }));
    const { container, onPropertyClick } = view({ properties: many as never, title: 'Our picks', subtitle: 'Fresh', onViewAll });
    expect(screen.getByText('Our picks')).toBeTruthy();
    expect(screen.getByText('Fresh')).toBeTruthy();
    expect(screen.queryByText('Shop 6')).toBeNull();
    expect((container.querySelector('section > div:last-child') as HTMLElement).style.paddingBottom).toBe('173px');
    const viewAll = screen.getByText('featured.viewAll →');
    fireEvent.click(viewAll);
    expect(onViewAll).toHaveBeenCalledTimes(1);
    fireEvent.mouseOver(viewAll);
    expect(viewAll.getAttribute('style')).toContain('color: rgb(15, 23, 42)');
    fireEvent.mouseOut(viewAll);
    fireEvent.click(screen.getByText('Shop 2'));
    expect(onPropertyClick).toHaveBeenCalledWith(many[2]);
    const img = container.querySelectorAll('img')[0] as HTMLImageElement;
    fireEvent.mouseOver(img);
    expect(img.style.transform).toBe('scale(1.05)');
    fireEvent.mouseOut(img);
    expect(img.style.transform).toBe('scale(1)');
    const cta = screen.getAllByText('featured.viewProperty →')[0] as HTMLElement;
    fireEvent.mouseOver(cta);
    expect(cta.style.transform).toBe('translateY(-1px)');
  });
});
