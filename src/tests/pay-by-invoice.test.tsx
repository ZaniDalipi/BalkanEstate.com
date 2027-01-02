/** The payment window takes no online payments: it explains paying by invoice. */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PaymentWindow from '@/components/shared/PaymentWindow';

vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: null, isAuthenticated: false }, dispatch: vi.fn() }) }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    i18n: { language: 'en' },
    t: (key: string, options?: string | { defaultValue?: string; plan?: string }) =>
      typeof options === 'string' ? options : (options?.defaultValue ?? key).replace('{{plan}}', options?.plan ?? ''),
  }),
}));

const show = (planInterval: 'month' | 'once') => render(
  <PaymentWindow isOpen onClose={vi.fn()} planName="Pro & Monthly" planPrice={25} planInterval={planInterval} userRole="agent" onSuccess={vi.fn()} onError={vi.fn()} />,
);

describe('payment window', () => {
  it('says how to pay by invoice and offers no card, Google Pay or Apple Pay', () => {
    show('month');
    expect(screen.getByRole('heading', { name: 'Pay by invoice' })).toBeInTheDocument();
    expect(screen.getByText('Online payment is not available yet.')).toBeInTheDocument();
    expect(screen.getByText(/My Account → Subscription/)).toBeInTheDocument();
    expect(screen.queryByText(/Google Pay|Apple Pay|partner/)).toBeNull();
  });

  it('asks for the invoice in an email that names the plan', () => {
    show('month');
    const link = screen.getByRole('link', { name: 'Ask for an invoice' }).getAttribute('href')!;
    expect(link).toMatch(/^mailto:sales@balkanestateai\.com\?/);
    expect(new URL(link).searchParams.get('subject')).toBe('Invoice for Pro & Monthly');
    expect(new URL(link).searchParams.get('body')).toContain('Pro & Monthly');
  });

  it('sends the code of a promotion to the field in the window', () => {
    show('once');
    expect(screen.getByText(/Enter it here, at the top/)).toBeInTheDocument();
    expect(screen.queryByText(/My Account/)).toBeNull();
  });
});
