/**
 * Characterization tests for RentalHistorySection, written before the P3-B6d split and kept
 * unchanged after it: who sees it, the current let as an entry (weekly and daily rents as a
 * month), the income per period, per year and in total (whole months, at least one), the
 * average rent, and the add / delete requests.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';
import { getCurrencySymbol } from '@/src/shared/utils/currency';

const h = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn() }));
vi.mock('@/src/features/properties', async (orig) => ({
  ...(await orig<object>()),
  addRentalHistoryEntry: (...a: unknown[]) => h.add(...a),
  deleteRentalHistoryEntry: (...a: unknown[]) => h.remove(...a),
}));

import RentalHistorySection from '../presentation/components/RentalHistorySection';

const at = (iso: string) => new Date(iso).getTime();
const money = (n: number) => `${getCurrencySymbol('Albania')}${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(n)}`;
const home = (overrides: Partial<Property> = {}) => ({
  id: 'p1', listingType: 'rent', status: 'available', country: 'Albania', price: 500, rentalHistory: [], ...overrides,
}) as unknown as Property;

beforeEach(() => {
  h.add.mockReset().mockResolvedValue({ id: 'p1', updated: true });
  h.remove.mockReset().mockResolvedValue({ id: 'p1', updated: true });
});

describe('RentalHistorySection', () => {
  it('is hidden for a sale, and for a visitor when there is no history; the owner sees the empty state', () => {
    const { container, rerender } = render(<RentalHistorySection property={home({ listingType: 'sale' } as Partial<Property>)} isOwner />);
    expect(container.innerHTML).toBe('');
    rerender(<RentalHistorySection property={home()} isOwner={false} />);
    expect(container.innerHTML).toBe('');
    rerender(<RentalHistorySection property={home()} isOwner />);
    expect(screen.getByText('rental:history.noHistory')).toBeTruthy();
  });

  it('adds up the income per period, per year and in total, and the average rent', () => {
    render(<RentalHistorySection isOwner={false} property={home({
      rentalHistory: [
        { _id: 'a', startDate: at('2024-01-15T12:00:00'), endDate: at('2024-07-15T12:00:00'), monthlyRent: 500 },
        { _id: 'b', startDate: at('2025-02-01T12:00:00'), endDate: at('2025-02-20T12:00:00'), monthlyRent: 700 },
      ],
    } as Partial<Property>)} />);
    // 6 whole months at 500; 19 days still count as one month at 700.
    expect(screen.getAllByText(money(3000)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(money(700)).length).toBeGreaterThan(0);
    expect(screen.getByText(money(3700))).toBeTruthy();
    expect(screen.getByText(money(600))).toBeTruthy();
    expect(screen.getByText('2024')).toBeTruthy();
    expect(screen.getByText('2025')).toBeTruthy();
  });

  it('shows the current let as an entry, a weekly rent as 4.33 weeks', () => {
    render(<RentalHistorySection isOwner={false} property={home({
      status: 'rented', rentPeriod: 'weekly', price: 100,
      rentedAt: at('2026-01-01T12:00:00'), rentedUntil: at('2026-04-01T12:00:00'),
    } as Partial<Property>)} />);
    expect(screen.getByText('rental:history.current')).toBeTruthy();
    expect(screen.getByText(`${money(433)}/rental:history.mo`)).toBeTruthy();
    expect(screen.getAllByText(money(1299)).length).toBeGreaterThan(0);
  });

  it('the owner adds a past let (only with dates and rent) and deletes one', async () => {
    const onPropertyUpdate = vi.fn();
    const { container } = render(<RentalHistorySection isOwner onPropertyUpdate={onPropertyUpdate} property={home({
      rentalHistory: [{ _id: 'a', startDate: at('2024-01-15T12:00:00'), endDate: at('2024-07-15T12:00:00'), monthlyRent: 500 }],
    } as Partial<Property>)} />);
    fireEvent.click(screen.getByText('rental:history.addEntry'));
    fireEvent.click(screen.getByText('rental:history.save'));
    expect(h.add).not.toHaveBeenCalled();

    const [start, end] = container.querySelectorAll<HTMLInputElement>('input[type="date"]');
    fireEvent.change(start, { target: { value: '2023-01-01' } });
    fireEvent.change(end, { target: { value: '2023-06-01' } });
    fireEvent.change(container.querySelector('input[type="number"]')!, { target: { value: '450' } });
    fireEvent.click(screen.getByText('rental:history.save'));
    await waitFor(() => expect(onPropertyUpdate).toHaveBeenCalledWith({ id: 'p1', updated: true }));
    expect(h.add).toHaveBeenCalledWith('p1', { startDate: '2023-01-01', endDate: '2023-06-01', monthlyRent: 450, tenantName: undefined, notes: undefined });

    fireEvent.click(screen.getByTitle('common:delete'));
    await waitFor(() => expect(h.remove).toHaveBeenCalledWith('p1', 'a'));
    expect(onPropertyUpdate).toHaveBeenCalledTimes(2);
  });
});
