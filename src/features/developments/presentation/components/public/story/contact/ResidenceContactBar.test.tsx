import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { Development } from '../../../../../domain/types';
import { ResidenceContactBar } from './ResidenceContactBar';

vi.mock('react-i18next', async () => (await import('../../explorer/__tests__/i18nMock')).default);
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: null } }) }));
const h = vi.hoisted(() => ({ visible: true, scroll: vi.fn(), send: vi.fn() }));
vi.mock('./useContactBarVisible', () => ({ useContactBarVisible: () => h.visible }));
vi.mock('../../hero/useResidenceSections', () => ({ scrollToSection: (id: string) => h.scroll(id) }));
vi.mock('../../../../../data/developmentsApi', () => ({ sendResidenceInquiry: (...a: unknown[]) => h.send(...a) }));

const dev = {
  id: 'd', name: 'Aurora Residence', slug: 'aurora', builder: { name: 'Balkan Build' }, contact: { name: 'Zani', phone: '+389 11 111 111' },
} as Development;
const mount = (d: Development = dev) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ResidenceContactBar development={d} types={[]} />
    </QueryClientProvider>
  );

beforeEach(() => {
  h.visible = true;
  h.scroll = vi.fn();
  h.send = vi.fn();
});

describe('ResidenceContactBar', () => {
  it('says who the buyer reaches, and calls the sales number', () => {
    mount();
    const bar = screen.getByRole('complementary', { name: 'Contact the sales team' });
    expect(within(bar).getByText('Balkan Build')).toHaveClass('font-bold');
    expect(bar).toHaveTextContent('Zani');
    const call = within(bar).getByRole('link', { name: 'Call +389 11 111 111' });
    expect(call).toHaveAttribute('href', 'tel:+38911111111');
    expect(call).toHaveTextContent('Call');
  });

  it('opens the inquiry form right there, addressed to the builder, and sends it', async () => {
    h.send.mockResolvedValue({ message: 'ok' });
    mount();
    fireEvent.click(within(screen.getByRole('complementary')).getByRole('button', { name: 'Send inquiry' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Your message goes straight to Balkan Build.');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Ana Buyer' } });
    fireEvent.change(within(dialog).getByLabelText(/^Email/), { target: { value: 'ana@example.com' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send inquiry' }));
    await waitFor(() => expect(h.send).toHaveBeenCalledWith('aurora', expect.objectContaining({ name: 'Ana Buyer', email: 'ana@example.com' })));
    expect(await within(dialog).findByRole('status')).toHaveTextContent('your inquiry was sent');
  });

  it('calls the builder when the residence has no sales number of its own, and offers it in the inquiry too', () => {
    mount({ ...dev, contact: { name: 'Zani' }, builder: { name: 'Balkan Build', phone: '+389 2 333 444' } });
    const bar = screen.getByRole('complementary');
    expect(within(bar).getByRole('link', { name: 'Call +389 2 333 444' })).toHaveAttribute('href', 'tel:+3892333444');
    fireEvent.click(within(bar).getByRole('button', { name: 'Send inquiry' }));
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: 'Call +389 2 333 444' })).toHaveTextContent('+389 2 333 444');
  });

  it('without inquiries or a phone, it leads to the apartments', () => {
    mount({ ...dev, contact: undefined, allowUnitInquiries: false });
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View apartments' }));
    expect(h.scroll).toHaveBeenCalledWith('units');
  });

  it('steps aside while the contact section is on screen', () => {
    h.visible = false;
    mount();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
