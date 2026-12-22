import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TYPING_PAUSE_MS, useSearchBox } from './useSearchBox';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function open(committed: string) {
  const commit = vi.fn();
  const hook = renderHook(({ q }) => useSearchBox(q, commit), { initialProps: { q: committed } });
  return { commit, box: () => hook.result.current, link: (q: string) => hook.rerender({ q }) };
}
const pause = () => act(() => vi.advanceTimersByTime(TYPING_PAUSE_MS));

it('commits typing after a pause: the first search is a step, refining it is not', () => {
  const { box, commit, link } = open('');
  act(() => box().type('an'));
  expect(commit).not.toHaveBeenCalled();
  pause();
  expect(commit).toHaveBeenLastCalledWith('an', 'push');
  link('an');
  act(() => box().type('ana '));
  pause();
  expect(commit).toHaveBeenLastCalledWith('ana', 'replace');
  link('ana');
  // The space being typed stays; it is not a new search.
  expect(box().text).toBe('ana ');
  pause();
  expect(commit).toHaveBeenCalledTimes(2);
});

it('shows what Back brings, and does not search again for what was typed', () => {
  const { box, commit, link } = open('');
  act(() => box().submit('ana'));
  link('ana');
  commit.mockClear();
  link('');
  expect(box().text).toBe('');
  pause();
  expect(commit).not.toHaveBeenCalled();
});

it('forgets unsent typing when asked', () => {
  const { box, commit } = open('');
  act(() => box().type('an'));
  act(() => box().drop());
  pause();
  expect(box().text).toBe('');
  expect(commit).not.toHaveBeenCalled();
});
