import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, render, renderHook, screen } from '@testing-library/react';
import type { PublicUnit } from '../../../../domain/types';
import { REFRESH_MS, useRefreshing } from '../../shared/useRefreshing';
import { UnitsBrowser } from '../UnitsBrowser';

vi.mock('react-i18next', async () => (await import('../explorer/__tests__/i18nMock')).default);

const unit = (id: string, buildingName = 'A'): PublicUnit =>
  ({ id, unitNumber: id, unitType: 'apartment', availability: 'available', listingIds: [], buildingName }) as PublicUnit;

afterEach(() => vi.useRealTimers());

describe('useRefreshing', () => {
  it('is false at first, then true for a moment each time what is shown changes', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ s }) => useRefreshing(s), { initialProps: { s: 'a' } });
    expect(result.current).toBe(false);
    rerender({ s: 'b' });
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(REFRESH_MS));
    expect(result.current).toBe(false);
  });
});

describe('UnitsBrowser loading', () => {
  it('shows placeholders, never "no units", while the homes load', () => {
    render(<UnitsBrowser units={[]} slug="r" loading />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading homes…')).toBeInTheDocument();
    expect(screen.queryByText('No units yet.')).not.toBeInTheDocument();
  });

  it('when a filter changes the list: placeholders first, then the new homes', () => {
    vi.useFakeTimers();
    const { rerender } = render(<UnitsBrowser units={[unit('A1'), unit('A2')]} slug="r" />);
    expect(screen.getByText('A1')).toBeInTheDocument();
    rerender(<UnitsBrowser units={[unit('A2')]} slug="r" filtered />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('A2')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(REFRESH_MS));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('A2')).toBeInTheDocument();
  });
});
