import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AuctionEditForm from '../presentation/components/AuctionEditForm';

vi.mock('react-i18next', async () => (await import('@/src/features/listing-events/tests/testI18n')).englishDefaults());

const saveListingAuction = vi.fn();
vi.mock('../data/auctionApi', () => ({ saveListingAuction: (...args: unknown[]) => saveListingAuction(...args) }));

const inDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(12, 0, 0, 0);
  return d;
};
const dmy = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

const renderForm = (saved: Parameters<typeof AuctionEditForm>[0]['saved']) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuctionEditForm propertyId="p1" saved={saved} />
    </QueryClientProvider>,
  );
};

describe('AuctionEditForm (My Listings)', () => {
  beforeEach(() => {
    saveListingAuction.mockReset();
    saveListingAuction.mockResolvedValue({ id: 'p1' });
  });

  it('adds an auction to a listing that has none, checking the fields first', async () => {
    renderForm(null);
    expect(screen.getByRole('button', { name: 'Save auction' })).toBeDisabled();

    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(screen.getByRole('button', { name: 'Save auction' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose the auction date');
    expect(saveListingAuction).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: dmy(inDays(20)) } });
    fireEvent.change(screen.getByLabelText('Auction venue'), { target: { value: 'Notary office, Skopje' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save auction' }));

    await waitFor(() => expect(saveListingAuction).toHaveBeenCalledWith('p1', expect.objectContaining({ mode: 'in_person', location: 'Notary office, Skopje' })));
    expect(await screen.findByRole('status')).toHaveTextContent('Auction saved');
  });

  it('removes a saved auction when switched off and saved', async () => {
    renderForm({ startsAt: inDays(10).toISOString(), mode: 'online', url: 'https://bank.example/a/1' });
    expect(screen.getByLabelText('Auction link')).toHaveValue('https://bank.example/a/1');

    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(screen.getByRole('button', { name: 'Save auction' }));

    await waitFor(() => expect(saveListingAuction).toHaveBeenCalledWith('p1', null));
    expect(await screen.findByRole('status')).toHaveTextContent('Auction removed');
  });

  it('explains a refused save next to the fields', async () => {
    saveListingAuction.mockRejectedValue(Object.assign(new Error('Validation failed'), { statusCode: 400 }));
    renderForm({ startsAt: inDays(10).toISOString(), mode: 'online', url: 'https://bank.example/a/1' });
    fireEvent.click(screen.getByRole('button', { name: 'Save auction' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("can't be saved as they are");
  });
});
