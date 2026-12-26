import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ListingLimitWarningModal from '@/components/shared/ListingLimitWarningModal';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) }),
}));

describe('The listing limit dialog', () => {
  it.each([false, true])('offers the plans and a way out, no game (paid plan: %s)', (isSubscriber) => {
    const [onClose, onViewPlans] = [vi.fn(), vi.fn()];
    render(<ListingLimitWarningModal isOpen onClose={onClose} onViewPlans={onViewPlans} isSubscriber={isSubscriber} />);
    expect(screen.queryByText(/play|win/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'View plans' }));
    expect(onViewPlans).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'listingLimit.maybeLater' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
