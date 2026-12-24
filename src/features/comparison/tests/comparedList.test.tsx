import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { addCompared, removeCompared, isComparisonFull, MAX_COMPARED } from '../domain/comparedList';
import { useComparedIds, useCompareActions, comparedIdsNow } from '@/src/features/comparison';

describe('comparedList', () => {
  it('adds up to five distinct listings, removes', () => {
    let ids: string[] = [];
    for (const id of ['a', 'b', 'a', 'c', 'd', 'e', 'f']) ids = addCompared(ids, id);
    expect(ids).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(MAX_COMPARED).toBe(5);
    expect(isComparisonFull(ids)).toBe(true);
    expect(removeCompared(ids, 'b')).toEqual(['a', 'c', 'd', 'e']);
  });

  it('keeps the same list when nothing is added', () => {
    const ids = ['a'];
    expect(addCompared(ids, 'a')).toBe(ids);
  });
});

describe('the compared homes store', () => {
  it('adds, removes and clears for every reader', () => {
    const ids = renderHook(() => useComparedIds());
    const actions = renderHook(() => useCompareActions());
    act(() => { actions.result.current.add('p1'); actions.result.current.add('p2'); });
    expect(ids.result.current).toEqual(['p1', 'p2']);
    act(() => actions.result.current.remove('p1'));
    expect(comparedIdsNow()).toEqual(['p2']);
    act(() => actions.result.current.clear());
    expect(ids.result.current).toEqual([]);
  });
});
