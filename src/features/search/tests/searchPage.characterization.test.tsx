/**
 * Characterization tests for the search page shell, written before the P3-B6c split and kept
 * unchanged after it (except mock and import paths, which follow the move). The page's state
 * hook is a stub here (it has its own characterization test), and so is the panel timing
 * (`planPanels`, deferred mounts; covered by their own tests): what is pinned is what the page
 * itself decides — SEO and the ItemList JSON-LD, the loading bar, the desktop split view, the
 * phone's floating bar, view toggle and filters sheet, the draw hint, the AI chat dialog, the
 * toast and the crash-recovery notice.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';
import { initialFilters } from '@/src/shared/types/models';

const h = vi.hoisted(() => ({
  page: {} as Record<string, unknown>,
  guard: { recovered: false, switched: false, beginSwitch: vi.fn() },
  listProps: null as null | Record<string, unknown>,
  mapProps: null as null | Record<string, unknown>,
  navigate: vi.fn(),
}));

vi.mock('@/src/features/search/presentation/hooks/useSearchPage', () => ({ useSearchPage: () => h.page }));
// Harness (added with the P3-B6c split): the page's parts now translate with their own
// useTranslation, so it answers like the page stub's `t` below (the English fallback).
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key), i18n: { language: 'en' } }),
}));
vi.mock('@/src/features/map', () => ({
  LazyMap: (p: Record<string, unknown>) => { h.mapProps = p; return <div data-testid="map" />; },
  useWarmMap: vi.fn(),
  MapLoadingVeil: () => null,
}));
vi.mock('@/src/features/search/presentation/components/results/PropertyList', () => ({
  default: (p: Record<string, unknown>) => { h.listProps = p; return <div data-testid="list" />; },
}));
vi.mock('@/src/features/search/presentation/components/ai/AiSearch', () => ({ default: () => <div data-testid="ai-search" /> }));
vi.mock('@/src/features/search/presentation/components/SearchHeader', () => ({ default: () => <div data-testid="search-header" /> }));
vi.mock('@/src/features/search/presentation/components/SearchLocationBar', () => ({ default: () => <div data-testid="location-bar" /> }));
vi.mock('@/src/features/search/presentation/components/SearchMobileFilters', () => ({
  default: ({ onClose }: { onClose: () => void }) => <div data-testid="filters-sheet"><button onClick={onClose}>close-sheet</button></div>,
}));
vi.mock('@/src/features/search/presentation/components/splitView/MapSearchDock', () => ({
  default: ({ shown, children }: { shown: boolean; children: React.ReactNode }) => <div data-testid="dock" data-shown={shown}>{children}</div>,
}));
vi.mock('@/src/features/search/presentation/components/splitView/ListCollapseTab', () => ({
  default: ({ count }: { count: number | null }) => <div data-testid="collapse-tab">{String(count)}</div>,
}));
vi.mock('@/src/features/search/presentation/components/splitView/useListCollapse', () => ({ useListCollapse: () => ({ collapsed: false, toggle: vi.fn() }) }));
vi.mock('@/src/features/search/presentation/hooks/useViewSwitchGuard', () => ({ useViewSwitchGuard: () => h.guard }));
vi.mock('@/src/features/search/presentation/hooks/useListMemory', () => ({
  useListMemory: () => ({ panelRef: { current: null }, initialVisibleCount: 20, onVisibleCountChange: vi.fn() }),
}));
vi.mock('@/src/features/search/domain/panelHandoff', () => ({
  planPanels: () => ({ renderList: true, renderMap: true, listPending: false, mapPending: false }),
}));
vi.mock('@/src/shared/hooks/useDeferredMount', () => ({ useDeferredMount: () => true }));
vi.mock('@/src/shared/hooks/useSettledHidden', () => ({ useSettledHidden: () => false }));
vi.mock('@/src/shared/components/classic/Modal', () => ({
  default: ({ isOpen, title, onClose, children }: { isOpen: boolean; title: string; onClose: () => void; children: React.ReactNode }) =>
    isOpen ? <div role="dialog" aria-label={title}>{children}<button onClick={onClose}>close-dialog</button></div> : null,
}));
vi.mock('@/src/shared/components/classic/Toast', () => ({
  default: ({ show, message, onClose }: { show: boolean; message: string; onClose: () => void }) =>
    show ? <div role="status">{message}<button onClick={onClose}>close-toast</button></div> : null,
}));
vi.mock('@/src/shared/components/seo', () => ({
  SEO: (p: { title: string; description: string; canonical: string; noindex: boolean }) => (
    <meta data-testid="seo" data-title={p.title} data-description={p.description} data-canonical={p.canonical} data-noindex={String(p.noindex)} />
  ),
}));
vi.mock('react-helmet-async', () => ({ Helmet: ({ children }: { children: React.ReactNode }) => <div data-testid="helmet">{children}</div> }));
vi.mock('@/src/shared/components/avatar/DefaultAvatar', () => ({ default: () => null }));
vi.mock('@/src/shared/components/ui/LiquidGlassSwitch', () => ({
  LiquidGlassSwitch: ({ options, value, onChange }: { options: Array<{ value: string; label: string }>; value: string; onChange: (v: string) => void }) => (
    <div>{options.map(o => <button key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
  ),
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.navigate }));

import SearchPage from '../presentation/pages/SearchPage';

const listing = (id: string, extra: Partial<Property> = {}): Property => ({
  id, title: `Flat ${id}`, city: 'Tirana', country: 'Albania', price: 90_000, beds: 2, baths: 1, sqft: 60,
  propertyType: 'apartment', imageUrl: `https://img/${id}.jpg`, ...extra,
}) as unknown as Property;

const page = (extra: Record<string, unknown> = {}) => {
  const fns = [
    'dispatch', 'updateSearchPageState', 'setIsQueryInputFocused', 'setToast', 'setHoveredPropertyId', 'setShowMapHint',
    'setShowDrawHint', 'handleSuggestionClick', 'handleSelectSuggestion', 'toggleDrawing', 'handleClearDrawnArea',
    'handleDrawComplete', 'handleFilterChange', 'handleSearch', 'handleLocalFilterChange', 'handleResetFilters',
    'handleSortChange', 'handleSaveSearch', 'handleSaveSearchArea', 'handleSaveSearchFilters', 'handleSearchClick',
    'handleSearchModeChange', 'handleAiChatHistoryChange', 'handleMapMove', 'handleRecenterOnUser', 'handleResetView',
    'handleApplyAiFilters', 'handleApplyFiltersFromModal', 'onFlyComplete',
  ];
  h.page = {
    ...Object.fromEntries(fns.map(f => [f, vi.fn()])),
    t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key),
    state: {}, properties: [], isAuthenticated: false, isLoadingProperties: false, currentUser: null,
    filters: initialFilters, activeFilters: initialFilters, mobileView: 'list', searchMode: 'manual',
    aiChatHistory: [], isAiChatModalOpen: false, isFiltersOpen: false,
    isMobile: false, isTablet: false, isQueryInputFocused: false,
    toast: { show: false, message: '', type: 'success' }, isSaving: false, isDrawing: false, flyToTarget: null,
    localFilters: initialFilters, suggestions: [], searchWrapperRef: { current: null }, isSearchingLocation: false,
    hoveredPropertyId: null, showMapHint: false, showDrawHint: false, fallbackLocation: null,
    mapBounds: null, mapCentre: null, drawnBounds: null, baseFilteredProperties: [], mapProperties: [],
    listProperties: [], isTextRelaxed: false, outOfArea: null, isQueryUnmatched: false,
    seoTitle: 'Homes for sale', seoDescription: 'Find a home', userLocation: null,
    // Main's server search: every match, the map's clusters and the error state (harness: the new fields).
    matchCount: ((extra as { listProperties?: unknown[] }).listProperties ?? []).length, mapClusters: [], isSearchError: false, retrySearch: vi.fn(),
    ...extra,
  };
  return h.page as Record<string, ReturnType<typeof vi.fn>>;
};

const onToggleSidebar = vi.fn();
const renderPage = () => render(<SearchPage onToggleSidebar={onToggleSidebar} />);

beforeEach(() => {
  h.listProps = null;
  h.mapProps = null;
  h.guard = { recovered: false, switched: false, beginSwitch: vi.fn() };
  h.navigate.mockReset();
  onToggleSidebar.mockReset();
  window.history.replaceState(null, '', '/search');
});

describe('SEO', () => {
  it('indexes only the unfiltered page, with a canonical /search and a hidden h1', () => {
    page();
    const { unmount } = renderPage();
    const seo = screen.getByTestId('seo');
    expect(seo).toHaveAttribute('data-title', 'Homes for sale');
    expect(seo).toHaveAttribute('data-description', 'Find a home');
    expect(seo).toHaveAttribute('data-canonical', `${window.location.origin}/search`);
    expect(seo).toHaveAttribute('data-noindex', 'false');
    expect(screen.getByRole('heading', { level: 1, name: 'Homes for sale' })).toHaveClass('sr-only');
    unmount();

    window.history.replaceState(null, '', '/search?city=Tirana');
    renderPage();
    expect(screen.getByTestId('seo')).toHaveAttribute('data-noindex', 'true');
  });

  it('describes the first 20 listed homes as an ItemList, and nothing when the list is empty', () => {
    const homes = Array.from({ length: 22 }, (_, i) => listing(`h${i}`));
    homes[0] = listing('h0', { title: '', currency: 'USD' } as Partial<Property>);
    page({ listProperties: homes });
    const { unmount } = renderPage();
    const json = JSON.parse(screen.getByTestId('helmet').querySelector('script')!.textContent!);
    expect(json).toMatchObject({ '@type': 'ItemList', name: 'Homes for sale', numberOfItems: 22 });
    expect(json.itemListElement).toHaveLength(20);
    const first = json.itemListElement[0];
    expect(first).toMatchObject({ '@type': 'ListItem', position: 1, name: '2-Bed apartment in Tirana, Albania', image: 'https://img/h0.jpg' });
    expect(first.url).toMatch(new RegExp(`^${window.location.origin}/property/`));
    expect(first.item).toMatchObject({
      '@type': 'RealEstateListing',
      offers: { '@type': 'Offer', price: 90_000, priceCurrency: 'USD' },
      numberOfBedrooms: 2, numberOfBathroomsTotal: 1,
      floorSize: { value: 60, unitCode: 'MTK' },
      address: { addressLocality: 'Tirana', addressCountry: 'Albania' },
    });
    expect(json.itemListElement[1].item.offers.priceCurrency).toBe('EUR');
    unmount();

    page();
    renderPage();
    expect(screen.queryByTestId('helmet')).toBeNull();
  });
});

describe('desktop split view', () => {
  it('shows the list with its search header beside the map, a map dock and the fold tab', () => {
    const homes = [listing('a'), listing('b')];
    page({ listProperties: homes, mapProperties: [...homes, listing('c')] });
    renderPage();
    expect(screen.getByTestId('search-header')).toBeInTheDocument();
    expect(screen.getByTestId('list')).toBeInTheDocument();
    expect(screen.getByTestId('map')).toBeInTheDocument();
    expect(screen.getByTestId('dock')).toHaveAttribute('data-shown', 'false');
    expect(screen.getByTestId('collapse-tab')).toHaveTextContent('2');
    expect(h.listProps).toMatchObject({ properties: homes, showFilters: true, showList: true, isMobile: false, initialVisibleCount: 20 });
    expect((h.mapProps!.properties as Property[]).map(p => p.id)).toEqual(['a', 'b', 'c']);
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('while loading: a progress bar, and the fold tab without a count', () => {
    page({ isLoadingProperties: true });
    renderPage();
    expect(screen.getByRole('progressbar', { name: 'Loading properties' })).toBeInTheDocument();
    expect(screen.getByTestId('collapse-tab')).toHaveTextContent('null');
    expect(h.mapProps!.busy).toBe(true);
  });

  it('AI mode hides the search header', () => {
    page({ searchMode: 'ai' });
    renderPage();
    expect(screen.queryByTestId('search-header')).toBeNull();
    expect(screen.getByTestId('list')).toBeInTheDocument();
  });
});

describe('on a phone', () => {
  it('has a floating bar: menu, filters, and the account for a member', () => {
    const p = page({ isMobile: true });
    const { unmount } = renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(onToggleSidebar).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Open filters' }));
    expect(p.updateSearchPageState).toHaveBeenCalledWith({ isFiltersOpen: true });
    expect(screen.queryByRole('button', { name: 'My account' })).toBeNull();
    expect(h.listProps).toMatchObject({ showFilters: false, isMobile: true });
    unmount();

    page({ isMobile: true, isAuthenticated: true, currentUser: { id: 'u1', name: 'Ana' } });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'My account' }));
    expect(h.navigate).toHaveBeenCalledWith('/account');
  });

  it('switches between list and map, guarding the switch and dropping the map hint', () => {
    const p = page({ isMobile: true, showMapHint: true });
    renderPage();
    expect(screen.getByText('Tap "Map"')).toBeInTheDocument();
    const toggle = within(screen.getByRole('tablist', { name: 'View toggle' }));
    expect(toggle.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggle.getByRole('button', { name: 'Map' }));
    expect(h.guard.beginSwitch).toHaveBeenCalled();
    expect(p.updateSearchPageState).toHaveBeenCalledWith({ mobileView: 'map' });
    expect(p.setShowMapHint).toHaveBeenCalledWith(false);
  });

  it('a tablet has the toggle and the search header, but no floating bar', () => {
    page({ isTablet: true });
    renderPage();
    expect(screen.getByRole('tablist', { name: 'View toggle' })).toBeInTheDocument();
    expect(screen.getByTestId('search-header')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open menu' })).toBeNull();
    expect(screen.queryByTestId('dock')).toBeNull();
  });

  it('opens the filters as a full-screen sheet over a dimmed page, and closes it', () => {
    const p = page({ isMobile: true, isFiltersOpen: true });
    renderPage();
    expect(screen.getByTestId('filters-sheet')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'close-sheet' }));
    expect(p.updateSearchPageState).toHaveBeenCalledWith({ isFiltersOpen: false });
  });

  it('after a crash, reopens on the list and says why', () => {
    h.guard = { recovered: true, switched: false, beginSwitch: vi.fn() };
    const p = page({ isMobile: true, mobileView: 'map' });
    renderPage();
    expect(p.setToast).toHaveBeenCalledWith({
      show: true, type: 'success', message: 'The page restarted to free memory. The map loads when you tap Map.',
    });
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('overlays', () => {
  it('shows the draw hint until dismissed, but not while drawing or with an area drawn', () => {
    const p = page({ showDrawHint: true });
    const { unmount } = renderPage();
    expect(screen.getByText('Draw your own area')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss hint' }));
    expect(p.setShowDrawHint).toHaveBeenCalledWith(false);
    unmount();

    page({ showDrawHint: true, isDrawing: true });
    const drawing = renderPage();
    expect(screen.queryByText('Draw your own area')).toBeNull();
    drawing.unmount();

    page({ showDrawHint: true, drawnBounds: {} });
    renderPage();
    expect(screen.queryByText('Draw your own area')).toBeNull();
  });

  it('the AI chat dialog holds the assistant and closes through the state', () => {
    const p = page({ isAiChatModalOpen: true });
    renderPage();
    const dialog = screen.getByRole('dialog', { name: 'AI Property Search' });
    expect(within(dialog).getByTestId('ai-search')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'close-dialog' }));
    expect(p.updateSearchPageState).toHaveBeenCalledWith({ isAiChatModalOpen: false });
  });

  it('the toast shows the message and hides on close', () => {
    const p = page({ toast: { show: true, message: 'Search saved successfully!', type: 'success' } });
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Search saved successfully!');
    fireEvent.click(screen.getByRole('button', { name: 'close-toast' }));
    expect(p.setToast).toHaveBeenCalledWith({ show: false, message: 'Search saved successfully!', type: 'success' });
  });
});
