/**
 * Characterization tests for the search results list, written before the P3-B6c split and kept
 * unchanged after it (except mock and import paths, which follow the move): paging 20 at a time,
 * the reset on a filter change (not on a map move), the loading and refreshing placeholders on
 * desktop and phone, the empty state, the out-of-area banner, the sort menu, the AI switch and
 * the filter controls' changes. The cards and the heavy neighbours are stubs.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Filters, Property } from '@/src/shared/types/models';
import { initialFilters } from '@/src/shared/types/models';

vi.mock('@/src/features/property-details', () => ({
  PropertyCard: ({ property }: { property: Property }) => <div data-testid="card">{property.id}</div>,
  PropertyCardSkeleton: () => <div data-testid="skeleton" />,
  HighlightedPropertiesSection: () => <div data-testid="highlighted" />,
}));
vi.mock('@/src/features/search/presentation/components/ai/AiSearch', () => ({ default: () => <div data-testid="ai-search" /> }));
vi.mock('@/src/features/search/presentation/components/results/OutOfAreaBanner', () => ({
  default: (p: { kind: string; query: string; location: string | null; isQueryUnmatched: boolean }) => (
    <div data-testid="out-of-area">{`${p.kind}|${p.query}|${p.location}|${p.isQueryUnmatched}`}</div>
  ),
}));
vi.mock('@/src/features/listing-events', () => ({ EventFilterChips: () => null }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => <footer /> }));
vi.mock('@/src/features/promo', () => ({ AdSlot: () => null, interleaveInFeedAds: (cards: React.ReactNode[]) => cards }));
vi.mock('@/src/features/search/presentation/components/universal/UniversalSearchBox', () => ({
  default: (p: { value: string; onValueChange: (v: string) => void; onSubmit: () => void }) => (
    <input aria-label="where" value={p.value} onChange={e => p.onValueChange(e.target.value)} onKeyDown={e => e.key === 'Enter' && p.onSubmit()} />
  ),
}));
vi.mock('@/src/shared/hooks/useMediaQuery', () => ({ useShortLandscape: () => false }));

import PropertyList from '../presentation/components/results/PropertyList';

const observers: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
class CapturingObserver {
  constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) { observers.push(cb); }
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

const homes = (n: number, prefix = 'p'): Property[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}` }) as Property);

type Props = React.ComponentProps<typeof PropertyList>;
const baseProps = (extra: Partial<Props> = {}): Props => ({
  properties: homes(45),
  filters: initialFilters,
  onFilterChange: vi.fn(),
  onSearchClick: vi.fn(),
  onResetFilters: vi.fn(),
  onSortChange: vi.fn(),
  onSaveSearch: vi.fn(),
  isSaving: false,
  isMobile: false,
  showFilters: true,
  showList: true,
  searchMode: 'manual',
  onSearchModeChange: vi.fn(),
  onApplyAiFilters: vi.fn(),
  isAreaDrawn: false,
  aiChatHistory: [],
  onAiChatHistoryChange: vi.fn(),
  onDrawStart: vi.fn(),
  isDrawing: false,
  isSearchingLocation: false,
  ...extra,
});

const cards = () => screen.queryAllByTestId('card').map(c => c.textContent);
const skeletons = () => screen.queryAllByTestId('skeleton').length;
const scrollToEnd = () => act(() => { observers.at(-1)!([{ isIntersecting: true }]); });

beforeEach(() => {
  vi.useFakeTimers();
  observers.length = 0;
  vi.stubGlobal('IntersectionObserver', CapturingObserver);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('paging', () => {
  it('shows 20 cards, then 20 more 400ms after the end comes into view, with placeholders meanwhile', () => {
    const onVisibleCountChange = vi.fn();
    render(<PropertyList {...baseProps({ onVisibleCountChange })} />);
    expect(cards()).toHaveLength(20);
    expect(onVisibleCountChange).toHaveBeenLastCalledWith(20);

    scrollToEnd();
    expect(skeletons()).toBe(20);
    act(() => { vi.advanceTimersByTime(400); });
    expect(cards()).toHaveLength(40);
    expect(onVisibleCountChange).toHaveBeenLastCalledWith(40);

    scrollToEnd();
    expect(skeletons()).toBe(5);
    act(() => { vi.advanceTimersByTime(400); });
    expect(cards()).toHaveLength(45);
  });

  it('starts as deep as it is told to', () => {
    render(<PropertyList {...baseProps({ initialVisibleCount: 40 })} />);
    expect(cards()).toHaveLength(40);
  });

  it('starts over at 20 when the filters change, but not when the map moves', () => {
    const props = baseProps();
    const { rerender } = render(<PropertyList {...props} />);
    scrollToEnd();
    act(() => { vi.advanceTimersByTime(400); });
    expect(cards()).toHaveLength(40);

    rerender(<PropertyList {...props} properties={homes(45)} />);
    expect(cards()).toHaveLength(40);

    rerender(<PropertyList {...props} properties={homes(45)} filters={{ ...initialFilters, beds: 2 }} />);
    act(() => { vi.advanceTimersByTime(800); });
    expect(cards()).toHaveLength(20);
  });

  it('passes hover in and out to the map', () => {
    const onPropertyHover = vi.fn();
    render(<PropertyList {...baseProps({ properties: homes(1), onPropertyHover })} />);
    const card = screen.getByTestId('card').parentElement!;
    fireEvent.mouseEnter(card);
    fireEvent.mouseLeave(card);
    expect(onPropertyHover.mock.calls).toEqual([['p0'], [null]]);
  });
});

describe('loading and refreshing', () => {
  it('desktop: 6 placeholders while loading, and for 800ms after a filter change', () => {
    const props = baseProps();
    const { rerender } = render(<PropertyList {...props} isLoadingProperties />);
    expect(skeletons()).toBe(6);
    expect(cards()).toHaveLength(0);

    rerender(<PropertyList {...props} />);
    expect(cards()).toHaveLength(20);
    rerender(<PropertyList {...props} filters={{ ...initialFilters, minPrice: 1 }} />);
    expect(skeletons()).toBe(6);
    act(() => { vi.advanceTimersByTime(799); });
    expect(skeletons()).toBe(6);
    act(() => { vi.advanceTimersByTime(1); });
    expect(skeletons()).toBe(0);
    expect(cards()).toHaveLength(20);
  });

  it('phone: 4 placeholders while loading, none after a filter change', () => {
    const props = baseProps({ isMobile: true, showFilters: false });
    const { rerender } = render(<PropertyList {...props} isLoadingProperties />);
    expect(skeletons()).toBe(4);
    rerender(<PropertyList {...props} filters={{ ...initialFilters, minPrice: 1 }} />);
    expect(skeletons()).toBe(0);
    expect(cards()).toHaveLength(20);
  });
});

describe('results header and states', () => {
  it('offers relevance sorting only for typed text, and reports the choice', () => {
    const onSortChange = vi.fn();
    const { rerender } = render(<PropertyList {...baseProps({ onSortChange })} />);
    const sort = screen.getByRole('combobox', { name: 'search:filters.sortBy' });
    expect(within(sort).queryByText('search:sort.relevance')).toBeNull();
    expect(within(sort).getAllByRole('option')).toHaveLength(12);
    fireEvent.change(sort, { target: { value: 'price_asc' } });
    expect(onSortChange).toHaveBeenCalledWith('price_asc');

    rerender(<PropertyList {...baseProps({ filters: { ...initialFilters, query: 'Tirana' } })} />);
    expect(screen.getByText('search:sort.relevance')).toBeInTheDocument();
  });

  it('says so when nothing matches, and offers a reset', () => {
    const onResetFilters = vi.fn();
    render(<PropertyList {...baseProps({ properties: [], onResetFilters })} />);
    expect(screen.getByText('search:results.noResults')).toBeInTheDocument();
    const resets = screen.getAllByRole('button', { name: /search:filters.resetFilters/ });
    fireEvent.click(resets.at(-1)!);
    expect(onResetFilters).toHaveBeenCalled();
  });

  it('shows the out-of-area banner, and hides the highlighted strip only for promoted results', () => {
    const { rerender } = render(<PropertyList {...baseProps({
      outOfArea: 'nearest', fallbackLocation: 'Durrës', isQueryUnmatched: true, filters: { ...initialFilters, query: 'Budva' },
    })} />);
    expect(screen.getByTestId('out-of-area')).toHaveTextContent('nearest|Budva|Durrës|true');
    expect(screen.getByTestId('highlighted')).toBeInTheDocument();
    rerender(<PropertyList {...baseProps({ outOfArea: 'promoted' })} />);
    expect(screen.queryByTestId('highlighted')).toBeNull();
  });

  it('notes a relaxed text search under the count, unless the area banner shows', () => {
    const { rerender } = render(<PropertyList {...baseProps({ isTextRelaxed: true, filters: { ...initialFilters, query: 'Sukth' } })} />);
    expect(screen.getByText('search:showingInArea')).toBeInTheDocument();
    rerender(<PropertyList {...baseProps({ isTextRelaxed: true, outOfArea: 'nearest' })} />);
    expect(screen.queryByText('search:showingInArea')).toBeNull();
  });
});

describe('search modes', () => {
  it('a visitor is asked to sign in for AI search; a member switches to it', () => {
    const onOpenAuthModal = vi.fn();
    const onSearchModeChange = vi.fn();
    const { rerender } = render(<PropertyList {...baseProps({ onOpenAuthModal, onSearchModeChange })} />);
    fireEvent.click(screen.getByRole('button', { name: 'search:ai.title' }));
    expect(onOpenAuthModal).toHaveBeenCalled();
    expect(onSearchModeChange).not.toHaveBeenCalled();

    rerender(<PropertyList {...baseProps({ onOpenAuthModal, onSearchModeChange, isAuthenticated: true })} />);
    fireEvent.click(screen.getByRole('button', { name: 'search:ai.title' }));
    expect(onSearchModeChange).toHaveBeenCalledWith('ai');
  });

  it('AI mode shows the assistant instead of the filters, on desktop and phone', () => {
    const { rerender } = render(<PropertyList {...baseProps({ searchMode: 'ai' })} />);
    expect(screen.getByTestId('ai-search')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'search:searchButton' })).toBeNull();
    rerender(<PropertyList {...baseProps({ searchMode: 'ai', isMobile: true })} />);
    expect(screen.getByTestId('ai-search')).toBeInTheDocument();
    expect(cards()).toHaveLength(0);
  });

  it('a phone list without filters has no mode switch', () => {
    render(<PropertyList {...baseProps({ isMobile: true, showFilters: false })} />);
    expect(screen.queryByRole('button', { name: 'search:ai.title' })).toBeNull();
    expect(cards()).toHaveLength(20);
  });
});

describe('desktop actions and filters', () => {
  it('search, reset and save call through; saving disables save', () => {
    const p = baseProps();
    const { rerender } = render(<PropertyList {...p} />);
    fireEvent.click(screen.getByRole('button', { name: 'search:searchButton' }));
    fireEvent.click(screen.getByRole('button', { name: 'search:filters.resetFilters' }));
    fireEvent.click(screen.getByRole('button', { name: 'search:savedSearch.saveSearch' }));
    expect(p.onSearchClick).toHaveBeenCalled();
    expect(p.onResetFilters).toHaveBeenCalled();
    expect(p.onSaveSearch).toHaveBeenCalled();
    rerender(<PropertyList {...p} isSaving isSearchingLocation />);
    expect(screen.getAllByText('search:ai.searching')).toHaveLength(2);
  });

  it('the folded filters show how many basic filters are set', () => {
    const filters: Filters = { ...initialFilters, query: 'Tirana', minPrice: 1000, hasDiscount: true, saleStatus: 'closed' };
    render(<PropertyList {...baseProps({ filters })} />);
    const toggle = screen.getByRole('button', { name: /search:filters.filters/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(toggle).getByText('4')).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(within(toggle).queryByText('4')).toBeNull();
  });

  it('prices are typed as digits and shown in the German format; cleared to null', () => {
    const onFilterChange = vi.fn();
    const { rerender } = render(<PropertyList {...baseProps({ onFilterChange })} />);
    const min = screen.getByRole('textbox', { name: 'search:filters.min search:filters.priceRange' });
    fireEvent.change(min, { target: { value: '€120.000' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('minPrice', 120000);
    rerender(<PropertyList {...baseProps({ onFilterChange, filters: { ...initialFilters, minPrice: 120000 } })} />);
    expect(min).toHaveValue('120.000');
    fireEvent.change(min, { target: { value: '' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('minPrice', null);
  });

  it('the advanced filters toggle values on and off', () => {
    const onFilterChange = vi.fn();
    const filters: Filters = { ...initialFilters, baths: 2, amenities: ['sauna'] };
    render(<PropertyList {...baseProps({ onFilterChange, filters })} />);
    fireEvent.click(screen.getByRole('button', { name: /search:filters.advancedFilters/ }));

    const baths = within(screen.getByText('search:filters.bathrooms').parentElement!);
    fireEvent.click(baths.getByRole('button', { name: '2+' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('baths', null);
    fireEvent.click(baths.getByRole('button', { name: '3+' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('baths', 3);

    fireEvent.click(screen.getAllByRole('button', { name: 'search:options.yes' })[0]);
    expect(onFilterChange).toHaveBeenLastCalledWith('hasBalcony', true);

    const tag = screen.getByPlaceholderText('search:amenities.placeholder');
    fireEvent.change(tag, { target: { value: ' Gym ' } });
    fireEvent.keyDown(tag, { key: 'Enter' });
    expect(onFilterChange).toHaveBeenLastCalledWith('amenities', ['sauna', 'gym']);
    fireEvent.click(screen.getByRole('button', { name: '×' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('amenities', []);
  });

  it('the sold toggle is not offered for rentals', () => {
    const { rerender } = render(<PropertyList {...baseProps()} />);
    expect(screen.getByText('search:filters.saleStatus')).toBeInTheDocument();
    rerender(<PropertyList {...baseProps({ filters: { ...initialFilters, listingType: 'rent' } })} />);
    expect(screen.queryByText('search:filters.saleStatus')).toBeNull();
  });
});
