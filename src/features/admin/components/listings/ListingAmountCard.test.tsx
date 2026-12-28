/** Staff add listings to a user's or an agency's month or year, or correct how many are used. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { own, shared } from '@/src/features/my-plan/tests/plans';
import { EMPTY_LISTING_CHANGE, readListingChange } from '../../utils/listingChange';

vi.unmock('react-i18next');
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
const { default: ListingAmountCard } = await import('./ListingAmountCard');

const show = (kind: 'user' | 'agency') => render(<QueryClientProvider client={createTestQueryClient()}><ListingAmountCard of={{ kind, id: 'x' }} /></QueryClientProvider>);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save change' }));

describe('readListingChange', () => {
  const read = (add: string, used = '') => readListingChange({ ...EMPTY_LISTING_CHANGE, add, used });
  it('takes whole numbers, a minus to take added ones back, and 0 used', () => {
    expect(read('100')).toEqual({ ok: true, value: { add: 100, tell: true } });
    expect(read('-20', '0')).toEqual({ ok: true, value: { add: -20, used: 0, tell: true } });
  });
  it.each([['', '', 'nothing'], ['0', '', 'nothing'], ['1.5', '', 'add'], ['100001', '', 'add'], ['', '-1', 'used']])('refuses add "%s", used "%s"', (add, used, problem) => {
    expect(read(add, used)).toEqual({ ok: false, problem });
  });
});

describe('ListingAmountCard', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => apiRequest.mockReset());

  it("adds to an agency's shared total", async () => {
    apiRequest.mockResolvedValueOnce({ agency: shared(5000, 40) });
    show('agency');
    expect(screen.getByTestId('listing-amount-loading')).toBeInTheDocument();
    expect(await screen.findByText(/40 of 5000 used/)).toBeInTheDocument();
    save();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter how many listings to add');
    expect(apiRequest).toHaveBeenCalledTimes(1);
    apiRequest.mockResolvedValueOnce({ agency: shared(6000, 40) });
    type('Listings to add', '1000');
    save();
    expect(await screen.findByText(/40 of 6000 used/)).toBeInTheDocument();
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(apiRequest).toHaveBeenLastCalledWith('/admin/agencies/x/listings', expect.objectContaining({ method: 'PATCH', body: { add: 1000, tell: true } }));
  });

  it('keeps what was typed and says why when saving failed', async () => {
    apiRequest.mockResolvedValueOnce({ own: own('year', 500, 10), agency: null });
    show('user');
    await screen.findByText(/10 of 500 used/);
    apiRequest.mockRejectedValueOnce(new Error('Could not save'));
    type('Correct how many are used', '499');
    save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
    expect(screen.getByLabelText('Correct how many are used')).toHaveValue(499);
  });

  it('has nothing to change without a paid plan', async () => {
    apiRequest.mockResolvedValueOnce({ own: own('online', 3, 1), agency: null });
    show('user');
    expect(await screen.findByText(/Give this account a plan first/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save change' })).toBeNull();
  });
});
