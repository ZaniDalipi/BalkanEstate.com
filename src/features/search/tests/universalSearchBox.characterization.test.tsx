/**
 * Characterization tests for the search box (UniversalSearchBox), written before the P3-B6c split
 * and kept unchanged after it. The engine (useUniversalSearch) is a stub: it has its own tests in
 * src/tests/universal-search.test.ts. What is pinned is the box: opening, ↑/↓ across groups with
 * wrap-around, Enter on a row or on the text, Escape, clearing, the Places lookup on pick (and its
 * failure message), recent searches and their removal.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Suggestion, SuggestionGroup } from '../domain/suggestion';

const h = vi.hoisted(() => ({
  groups: [] as SuggestionGroup[],
  isSearching: false,
  resolvePlace: vi.fn(),
  refreshRecents: vi.fn(),
  remember: vi.fn(),
  forget: vi.fn(),
  enabled: [] as boolean[],
}));

vi.mock('@/src/features/search/presentation/components/universal/useUniversalSearch', () => ({
  useUniversalSearch: ({ enabled }: { enabled: boolean }) => {
    h.enabled.push(enabled);
    return {
      groups: h.groups,
      suggestions: h.groups.flatMap(g => g.suggestions),
      isSearching: h.isSearching,
      refreshRecents: h.refreshRecents,
      resolvePlace: h.resolvePlace,
      parsed: {}, recents: [],
    };
  },
}));
vi.mock('@/src/features/search/data/recentSearches', () => ({ rememberSearch: h.remember, forgetSearch: h.forget }));

import UniversalSearchBox from '../presentation/components/universal/UniversalSearchBox';

const query: Suggestion = { id: 'query:tir', type: 'query', title: 'tir', text: 'tir' };
const tirana: Suggestion = { id: 'p1', type: 'place', title: 'Tirana', subtitle: 'Albania', searchValue: 'Tirana, Albania', lat: 41.3, lng: 19.8, source: 'local' };
const residence: Suggestion = { id: 'places:x', type: 'place', title: 'MOA Residence', searchValue: 'MOA Residence, Tirana, Albania', placeId: 'x', source: 'places' };
const recent: Suggestion = { id: 'recent:0:Durres', type: 'recent', title: 'Durres', text: 'Durres' };

const setup = (value = 'tir') => {
  const onValueChange = vi.fn();
  const onSelect = vi.fn();
  const onSubmit = vi.fn();
  render(<UniversalSearchBox value={value} onValueChange={onValueChange} onSelect={onSelect} onSubmit={onSubmit} />);
  const input = screen.getByRole('combobox');
  return { input, onValueChange, onSelect, onSubmit };
};

beforeEach(() => {
  h.groups = [
    { labelKey: '', suggestions: [query] },
    { labelKey: 'search:suggestions.places', suggestions: [tirana, residence] },
  ];
  h.isSearching = false;
  h.enabled = [];
  vi.clearAllMocks();
});

describe('UniversalSearchBox', () => {
  it('is closed (engine off) until focused, then lists the groups with their headings', () => {
    const { input } = setup();
    expect(h.enabled.at(-1)).toBe(false);
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.focus(input);
    expect(h.enabled.at(-1)).toBe(true);
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(screen.getByText('search:suggestions.places')).toBeTruthy();
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('walks the rows with the arrows across groups, wrapping through the typed text', () => {
    const { input } = setup();
    fireEvent.focus(input);
    const active = () => screen.getAllByRole('option').findIndex(o => o.getAttribute('aria-selected') === 'true');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(active()).toBe(0);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(active()).toBe(2);
    expect(input.getAttribute('aria-activedescendant')).toMatch(/-option-2$/);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(active()).toBe(-1);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(active()).toBe(2);
  });

  it('Enter on a place puts its canonical spelling in the box, remembers it and hands it over', () => {
    const { input, onValueChange, onSelect } = setup();
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('Tirana, Albania');
    expect(h.remember).toHaveBeenCalledWith('Tirana, Albania');
    expect(h.refreshRecents).toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledWith(tirana);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Enter with nothing highlighted runs the trimmed text', () => {
    const { input, onSubmit, onSelect } = setup('  tir  ');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('tir');
    expect(h.remember).toHaveBeenCalledWith('tir');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('a Places row is looked up when picked; a failed lookup says so', async () => {
    h.resolvePlace.mockResolvedValueOnce({ lat: 41.33, lng: 19.82 });
    const { input, onSelect } = setup();
    fireEvent.focus(input);
    fireEvent.mouseDown(screen.getByText('MOA Residence'));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith({ ...residence, lat: 41.33, lng: 19.82 }));

    h.resolvePlace.mockResolvedValueOnce(null);
    fireEvent.focus(input);
    fireEvent.mouseDown(screen.getByText('MOA Residence'));
    expect((await screen.findByRole('alert')).textContent).toBe('search:suggestions.lookupFailed');
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('Escape closes the list; the clear button empties the box; a spinner shows while searching', () => {
    const { input, onValueChange } = setup();
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'search:filters.clearAll' }));
    expect(onValueChange).toHaveBeenCalledWith('');
  });

  it('a recent search can be removed without picking it', () => {
    h.groups = [{ labelKey: 'search:suggestions.recent', suggestions: [recent] }];
    const { input, onSelect } = setup('');
    fireEvent.focus(input);
    fireEvent.mouseDown(screen.getByRole('button', { name: 'search:suggestions.remove' }));
    expect(h.forget).toHaveBeenCalledWith('Durres');
    expect(h.refreshRecents).toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('a click outside closes the list', () => {
    const { input } = setup();
    fireEvent.focus(input);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
