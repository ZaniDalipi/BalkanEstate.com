import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter, withNuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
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
    render(<UnitsBrowser units={[]} slug="r" loading />, { wrapper: NuqsTestingAdapter });
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading homes…')).toBeInTheDocument();
    expect(screen.queryByText('No units yet.')).not.toBeInTheDocument();
  });

  it('when a filter changes the list: placeholders first, then the new homes', () => {
    vi.useFakeTimers();
    const { rerender } = render(<UnitsBrowser units={[unit('A1'), unit('A2')]} slug="r" />, { wrapper: NuqsTestingAdapter });
    expect(screen.getByText('A1')).toBeInTheDocument();
    rerender(<UnitsBrowser units={[unit('A2')]} slug="r" filtered />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('A2')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(REFRESH_MS));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('A2')).toBeInTheDocument();
  });
});

describe('UnitsBrowser building', () => {
  const units = [unit('A1'), unit('B1', 'Block B')];

  it('lists the building the link names, and ignores one the residence does not have', () => {
    const { unmount } = render(<UnitsBrowser units={units} slug="r" />, { wrapper: withNuqsTestingAdapter({ searchParams: '?block=Block+B' }) });
    expect(screen.getByText('B1')).toBeInTheDocument();
    expect(screen.queryByText('A1')).not.toBeInTheDocument();
    unmount();
    render(<UnitsBrowser units={units} slug="r" />, { wrapper: withNuqsTestingAdapter({ searchParams: '?block=nope' }) });
    expect(screen.getByText('A1')).toBeInTheDocument();
  });

  it('writes the choice into the link and takes it out again', async () => {
    const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();
    render(<UnitsBrowser units={units} slug="r" />, { wrapper: withNuqsTestingAdapter({ searchParams: '?beds=2', onUrlUpdate, hasMemory: true }) });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Block B' } });
    await waitFor(() => expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?beds=2&block=Block+B'));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'all' } });
    await waitFor(() => expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?beds=2'));
  });
});
