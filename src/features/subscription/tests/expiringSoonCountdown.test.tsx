import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenService } from '@/src/shared/api/tokenService';
import SubscriptionExpiryModals from '../SubscriptionExpiryModals.lazy';

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  ...(await import('@/src/features/listing-events/components/testI18n')).englishDefaults(),
}));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: { role: 'agent', email: 'a@example.com' } } }) }));
// Taking a cancellation back is refused (402), so it goes on to the payment
vi.mock('../data/subscriptionApi', () => ({
  reactivateSubscription: async () => { throw new Error('ended'); },
  getProductsOrEmpty: async () => [{ productId: 'seller_pro_yearly', name: 'Pro Yearly', price: 99, billingPeriod: 'yearly' }],
}));
vi.mock('@/components/shared/PaymentWindow', () => ({
  default: ({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) =>
    isOpen ? <div data-testid="payment"><button onClick={onClose}>close payment</button><button onClick={onSuccess}>pay</button></div> : null,
}));

const setup = (msLeft: number) => {
  const props = {
    expiryInfo: {
      hasSubscription: true, isExpired: false, isExpiringSoon: true, hoursUntilExpiry: 1,
      expirationDate: new Date(Date.now() + msLeft).toISOString(), productId: 'seller_pro_yearly', status: 'active',
    },
    expiredPhase: null, onDismissWarning: vi.fn(), onReachedZero: vi.fn(), onDismissExpired: vi.fn(), onDismissExpiredFinal: vi.fn(), onPaymentSuccess: vi.fn(),
  };
  render(<SubscriptionExpiryModals {...props} />);
  return props;
};

describe('the warning that a plan is about to end', () => {
  beforeEach(() => {
    // The shared setup's storage remembers nothing
    const stored = new Map<string, string>();
    vi.mocked(localStorage.getItem).mockImplementation((key) => stored.get(key) ?? null);
    vi.mocked(localStorage.setItem).mockImplementation((key, value) => { stored.set(key, value); });
    vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('token');
  });
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

  it('counts the seconds and asks the server again at zero', () => {
    vi.useFakeTimers();
    const { onReachedZero } = setup(2000);
    expect(screen.getByRole('timer')).toHaveAccessibleName(/0 min 2 sec/);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByRole('timer')).toHaveAccessibleName(/0 min 0 sec/);
    expect(onReachedZero).toHaveBeenCalledTimes(1);
  });

  it('makes way for the payment window and comes back when it is closed unpaid', async () => {
    const { onDismissExpired } = setup(3_600_000);
    fireEvent.click(screen.getByRole('button', { name: /Renew Now/ }));
    await screen.findByTestId('payment');
    expect(screen.queryByRole('timer')).toBeNull();
    fireEvent.click(screen.getByText('close payment'));
    expect(screen.getByRole('timer')).toBeInTheDocument();
    // Trying to renew must not use up the first "expired" dialog
    expect(onDismissExpired).not.toHaveBeenCalled();
  });

  it('is gone once the plan is paid', async () => {
    const { onPaymentSuccess } = setup(3_600_000);
    fireEvent.click(screen.getByRole('button', { name: /Renew Now/ }));
    fireEvent.click(await screen.findByText('pay'));
    await waitFor(() => expect(onPaymentSuccess).toHaveBeenCalled());
    expect(screen.queryByRole('timer')).toBeNull();
  });
});
