/**
 * Characterization tests for the price history section, written before the P3-B6b split and
 * kept unchanged after it (except the mock path, if the hook moves): the history it shows
 * (recorded, or made up from the listing when nothing is recorded), its stat cards, the
 * timeline and the rental schedule. The test i18n mock returns keys; the language is 'en'.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { Property, PropertyPriceHistoryResponse } from '@/src/shared/types';

const h = vi.hoisted(() => ({ data: null as null | Partial<PropertyPriceHistoryResponse>, isLoading: false }));
vi.mock('../presentation/hooks/usePriceHistory', () => ({
  usePriceHistory: () => ({ data: h.data, isLoading: h.isLoading, error: null }),
}));

import PropertyPriceHistory from '../presentation/components/PropertyPriceHistory';

const DAY = 86_400_000;
const eur = (n: number) => `€${n.toLocaleString('en')}`;
const home = (extra: Partial<Property> = {}) => ({
  id: 'p1', price: 100_000, sqft: 50, listingType: 'sale', createdAt: Date.now() - 10 * DAY, ...extra,
}) as Property;

/** The stat card with this label: its value and sub line. */
const stat = (label: string) => {
  const card = screen.getByText(label).parentElement as HTMLElement;
  const lines = within(card).getAllByText(/.+/).map(el => el.textContent);
  return { value: lines[1], sub: lines[2] };
};

beforeEach(() => {
  h.data = null;
  h.isLoading = false;
});

describe('with nothing recorded', () => {
  it('shows the listing price as listed, with price per m² and the listing date', () => {
    render(<PropertyPriceHistory property={home()} />);
    expect(stat('property:priceHistorySection.currentPrice').value).toBe(eur(100_000));
    expect(stat('property:priceHistorySection.pricePerSqm').value).toBe(eur(2000));
    expect(stat('property:priceHistorySection.listed').value).toBe('property:priceHistorySection.daysAgo');
    expect(screen.queryByText('property:priceHistorySection.totalChange')).toBeNull();
    expect(screen.queryByText('property:priceHistorySection.priceTrend')).toBeNull();
    expect(screen.getByText('property:priceHistorySection.listedBadge')).toBeInTheDocument();
  });

  it('makes up the drop from the original price and its date', () => {
    render(<PropertyPriceHistory property={home({ originalPrice: 120_000, priceReducedAt: Date.now() })} />);
    expect(stat('property:priceHistorySection.listedAt').value).toBe(eur(120_000));
    expect(stat('property:priceHistorySection.totalChange')).toEqual({ value: `▼ ${eur(20_000)}`, sub: '-16.7%' });
    expect(stat('property:priceHistorySection.listed').value).toBe('property:priceHistorySection.today');
    expect(screen.getByText('property:priceHistorySection.priceTrend')).toBeInTheDocument();
    expect(screen.getByText('property:priceHistorySection.pricePerSqmTrend')).toBeInTheDocument();
    expect(screen.getByText(`▼ ${eur(20_000)} (-16.7%)`)).toBeInTheDocument();
  });
});

describe('with recorded changes', () => {
  it('uses the recorded history, counts it and charts the changes', () => {
    const at = (days: number) => new Date(Date.now() - days * DAY).toISOString();
    h.data = {
      currentPrice: 90_000, sqft: 45, listingType: 'sale', createdAt: at(30),
      history: [
        { id: 'a', propertyId: 'p1', price: 100_000, changeType: 'initial', changedAt: at(30) },
        { id: 'b', propertyId: 'p1', price: 110_000, previousPrice: 100_000, changeType: 'increase', percentageChange: 10, changedAt: at(20) },
        { id: 'c', propertyId: 'p1', price: 90_000, previousPrice: 110_000, changeType: 'decrease', percentageChange: -18.2, changedAt: at(0) },
      ],
    };
    render(<PropertyPriceHistory property={home()} />);
    expect(screen.getByText('property:priceHistorySection.records')).toBeInTheDocument();
    expect(stat('property:priceHistorySection.currentPrice').value).toBe(eur(90_000));
    expect(stat('property:priceHistorySection.totalChange')).toEqual({ value: `▼ ${eur(10_000)}`, sub: '-10.0%' });
    expect(stat('property:priceHistorySection.pricePerSqm').value).toBe(eur(2000));
    expect(stat('property:priceHistorySection.lastChanged')).toEqual({ value: 'property:priceHistorySection.today', sub: 'property:priceHistorySection.changesRecorded' });
    expect(screen.getByText('property:priceHistorySection.changeMagnitude')).toBeInTheDocument();
    expect(screen.getByText(`▲ ${eur(10_000)} (+10.0%)`)).toBeInTheDocument();
    expect(screen.getByText(`▼ ${eur(20_000)} (-18.2%)`)).toBeInTheDocument();
  });

  it('shows a shimmer instead of the charts while loading', () => {
    h.isLoading = true;
    const { container } = render(<PropertyPriceHistory property={home({ originalPrice: 120_000, priceReducedAt: Date.now() })} />);
    expect(container.querySelector('.animate-pulse')).not.toBeNull();
    expect(screen.queryByText('property:priceHistorySection.priceTrend')).toBeNull();
  });
});

describe('a rental', () => {
  it('lists its pricing schedule, marking the current period', () => {
    render(<PropertyPriceHistory property={home({
      listingType: 'rent', price: 600,
      priceIntervals: [
        { startDate: Date.now() + 30 * DAY, price: 800, label: 'Summer' },
        { startDate: Date.now() - DAY, endDate: Date.now() + 29 * DAY, price: 600 },
      ],
    } as Partial<Property>)} />);
    expect(screen.getByText('property:priceHistorySection.pricingSchedule')).toBeInTheDocument();
    expect(screen.getByText('Summer')).toBeInTheDocument();
    expect(screen.getAllByText('property:priceHistorySection.current')).toHaveLength(1);
    expect(screen.getByText(/ – property:priceHistorySection\.ongoing$/)).toBeInTheDocument();
  });
});
