import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useExplorerShown } from '../presentation/hooks/useExplorerShown';

/** A window of the given size, answering the two media queries the hook asks. */
const screenOf = (width: number, height: number) => {
  vi.stubGlobal('matchMedia', (query: string) => {
    const matches = query.includes('min-width: 768px') && !query.includes('orientation')
      ? width >= 768
      : width > height && height <= 500 && width >= 568;
    return { matches, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() };
  });
};
afterEach(() => vi.unstubAllGlobals());

describe('useExplorerShown', () => {
  it.each([
    [1440, 900, true],
    [820, 1180, true],
    [768, 1024, true],
    [393, 851, false],
    [320, 640, false],
    [844, 390, false],
  ])('at %i×%i: %s', (width, height, shown) => {
    screenOf(width, height);
    expect(renderHook(() => useExplorerShown()).result.current).toBe(shown);
  });
});
