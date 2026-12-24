/**
 * Characterization tests for RentalTermsSection, written before the P3-B6d split and kept
 * unchanged after it: hidden for a sale; the rent period; deposit; lease or stay length in the
 * rent's unit; the daily-only terms (check-in, cleaning, cancellation, breakfast, towels,
 * parking); availability; occupants; utilities and internet; tenant or guest requirements.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';
import { getCurrencySymbol } from '@/src/shared/utils/currency';

const translate = (key: string, fallback?: unknown) => {
  if (typeof fallback === 'string') return fallback;
  if (fallback && typeof fallback === 'object') {
    const o = fallback as Record<string, unknown>;
    const vars = Object.entries(o).filter(([k]) => k !== 'defaultValue').map(([k, v]) => `${k}=${v}`).join(',');
    return `${key}[${vars}]`;
  }
  return key;
};
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));

import RentalTermsSection from '../presentation/components/RentalTermsSection';

const home = (over: Record<string, unknown> = {}) => ({
  id: 'p1', listingType: 'rent', country: 'Albania', price: 500, ...over,
}) as unknown as Property;

describe('RentalTermsSection', () => {
  it('is hidden for a sale', () => {
    const { container } = render(<RentalTermsSection property={home({ listingType: 'sale' })} />);
    expect(container.innerHTML).toBe('');
  });

  it('shows a monthly let with deposit, lease range, availability now and no extras', () => {
    render(<RentalTermsSection property={home({ securityDeposit: 1200, minimumLeaseDuration: 6, maximumLeaseDuration: 12 })} />);
    expect(screen.getByText('rental:details.monthly')).toBeTruthy();
    expect(screen.getByText(`${getCurrencySymbol('Albania')}${new Intl.NumberFormat('de-DE').format(1200)}`)).toBeTruthy();
    expect(screen.getByText('rental:details.leaseDuration')).toBeTruthy();
    expect(screen.getByText('rental:details.minToMaxMonths[min=6,max=12]')).toBeTruthy();
    expect(screen.getByText('rental:details.immediately')).toBeTruthy();
    expect(screen.getAllByText('rental:details.no')).toHaveLength(2);
    expect(screen.queryByText('Breakfast')).toBeNull();
    expect(screen.queryByText('Check-in / Check-out')).toBeNull();
  });

  it('uses the rent unit for one-sided lease lengths', () => {
    const { unmount } = render(<RentalTermsSection property={home({ rentPeriod: 'weekly', minimumLeaseDuration: 2 })} />);
    expect(screen.getByText('rental:details.weekly')).toBeTruthy();
    expect(screen.getByText('rental:details.minWeeks[min=2]')).toBeTruthy();
    unmount();
    render(<RentalTermsSection property={home({ maximumLeaseDuration: 9 })} />);
    expect(screen.getByText('rental:details.maxMonths[max=9]')).toBeTruthy();
  });

  it('shows the daily-only terms in nights', () => {
    render(<RentalTermsSection property={home({
      rentPeriod: 'daily', minimumLeaseDuration: 3, checkInTime: '14:00', checkOutTime: '10:00',
      cleaningFee: 40, cancellationPolicy: 'strict', breakfastIncluded: true, utilitiesIncluded: true,
      tenantRequirements: ['No smoking', 'No pets'], maxOccupants: 4,
    })} />);
    expect(screen.getByText('rental:details.daily')).toBeTruthy();
    expect(screen.getByText('Stay Duration')).toBeTruthy();
    expect(screen.getByText('rental:details.minNights[min=3]')).toBeTruthy();
    expect(screen.getByText('14:00 / 10:00')).toBeTruthy();
    expect(screen.getByText(`${getCurrencySymbol('Albania')}40`)).toBeTruthy();
    expect(screen.getByText('Strict — 50% refund up to 1 week before')).toBeTruthy();
    expect(screen.getByText('Breakfast')).toBeTruthy();
    expect(screen.getAllByText('rental:details.yes')).toHaveLength(2);
    expect(screen.getAllByText('rental:details.no')).toHaveLength(3);
    expect(screen.getByText('Guest Requirements')).toBeTruthy();
    expect(screen.getByText('No pets')).toBeTruthy();
    expect(screen.getByText('rental:details.occupants[count=4]')).toBeTruthy();
  });

  it('shows a later availability date and tenant requirements for a long let', () => {
    render(<RentalTermsSection property={home({ availableFrom: '2099-03-05', tenantRequirements: ['Employed'], cancellationPolicy: 'custom' })} />);
    expect(screen.getByText(new Date('2099-03-05').toLocaleDateString('en-GB'))).toBeTruthy();
    expect(screen.getByText('rental:details.tenantRequirements')).toBeTruthy();
    expect(screen.queryByText('custom')).toBeNull();
  });

  it('shows an unknown cancellation policy as it is', () => {
    render(<RentalTermsSection property={home({ rentPeriod: 'daily', cancellationPolicy: 'custom' })} />);
    expect(screen.getByText('custom')).toBeTruthy();
  });
});
