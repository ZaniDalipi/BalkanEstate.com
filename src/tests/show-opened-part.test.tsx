import React from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useShowOpenedPart } from '@/src/shared/hooks/useShowOpenedPart';

const Page = ({ part }: { part?: string }) => <div ref={useShowOpenedPart<HTMLDivElement>(part)} />;
const scroll = vi.fn();
const width = (wide: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: wide, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }));

describe('the part of a page that was opened', () => {
  beforeEach(() => { vi.useFakeTimers(); scroll.mockReset(); Element.prototype.scrollIntoView = scroll; });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const wait = () => act(() => { vi.advanceTimersByTime(200); });

  it('comes into view on a phone, again for each other part', () => {
    width(false);
    const { rerender } = render(<Page part="viewings" />);
    wait();
    expect(scroll).toHaveBeenCalledTimes(1);
    rerender(<Page part="security" />);
    wait();
    expect(scroll).toHaveBeenCalledTimes(2);
  });

  it('moves nothing where the menu is beside it, or when nothing was chosen', () => {
    width(true);
    render(<Page part="viewings" />);
    wait();
    width(false);
    render(<Page />);
    wait();
    expect(scroll).not.toHaveBeenCalled();
  });
});
