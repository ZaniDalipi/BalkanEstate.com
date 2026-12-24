import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import { parseSearchQuery } from '@/shared/search';
import { assembleGroups, describeIntent, keepNewPlaces } from '../domain/suggestionBuild';
import type { PlaceSuggestion } from '../domain/suggestion';

const place = (id: string, title: string, searchValue: string): PlaceSuggestion =>
  ({ id, type: 'place', title, searchValue, source: 'places' });

describe('suggestionBuild', () => {
  it('keeps only new places with a title, at most five, and marks them taken', () => {
    const taken = new Set(['tirana, albania']);
    const kept = keepNewPlaces([
      place('a', 'Tirana', 'Tirana, Albania'),
      place('b', '', 'Nowhere'),
      place('c', 'Durres', 'Durres, Albania'),
      place('d', 'Durres', 'DURRES, ALBANIA'),
      ...['e', 'f', 'g', 'h', 'i'].map(id => place(id, id, `${id}, Albania`)),
    ], taken);
    expect(kept.map(p => p.id)).toEqual(['c', 'e', 'f', 'g', 'h']);
    expect(taken.has('durres, albania')).toBe(true);
  });

  it('describes what a sentence filters by', () => {
    expect(describeIntent(parseSearchQuery('3 bed villa with pool'))).toContain('3+ bed');
    expect(describeIntent(parseSearchQuery('Tirana'))).toBeUndefined();
  });

  it('offers recent searches on an empty box, at most four', () => {
    const recents = ['a', 'b', 'c', 'd', 'e'].map(text => ({ text }));
    const groups = assembleGroups({ trimmed: '', parsed: parseSearchQuery(''), recents, localPlaces: [], remote: [], propertyMatches: [] });
    expect(groups).toHaveLength(1);
    expect(groups[0].labelKey).toBe('search:suggestions.recent');
    expect(groups[0].suggestions.map(s => s.id)).toEqual(['recent:0:a', 'recent:1:b', 'recent:2:c', 'recent:3:d']);
    expect(assembleGroups({ trimmed: '', parsed: parseSearchQuery(''), recents: [], localPlaces: [], remote: [], propertyMatches: [] })).toEqual([]);
  });

  it('leads with the query, then places (own before remote, five at most), then listings', () => {
    const home = { id: 'h1', title: 'Flat in Tirana', city: 'Tirana', country: 'Albania' } as Property;
    const groups = assembleGroups({
      trimmed: 'tir',
      parsed: parseSearchQuery('tir'),
      recents: [{ text: 'old' }],
      localPlaces: [],
      remote: Array.from({ length: 6 }, (_, i) => place(`r${i}`, `R${i}`, `R${i}`)),
      propertyMatches: [{ doc: home }],
    });
    expect(groups.map(g => g.labelKey)).toEqual(['', 'search:suggestions.places', 'search:suggestions.listings']);
    expect(groups[0].suggestions[0]).toMatchObject({ id: 'query:tir', type: 'query', text: 'tir' });
    expect(groups[1].suggestions).toHaveLength(5);
    expect(groups[2].suggestions[0]).toMatchObject({ id: 'property:h1', title: 'Flat in Tirana' });
  });
});
