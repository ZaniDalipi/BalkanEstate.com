/** Starting a plan with the code from an email, and asking for the money back. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { readPlanCode } from '../domain/planCode';
import type { RefundOffer } from '../domain/refundOffer';

vi.unmock('react-i18next');
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
const { PlanCodeForm, RefundSection } = await import('../index');

const show = (what: React.ReactNode, address = '/') => render(<QueryClientProvider client={createTestQueryClient()}><MemoryRouter initialEntries={[address]}>{what}</MemoryRouter></QueryClientProvider>);

beforeAll(async () => { await import('@/src/i18n'); });
beforeEach(() => apiRequest.mockReset());

describe('a code for a plan', () => {
  it('reads what was typed', () => {
    expect(readPlanCode(' plan-abcd1234 ')).toEqual({ ok: true, value: 'PLAN-ABCD1234' });
    expect(readPlanCode('')).toEqual({ ok: false, error: 'empty' });
    expect(readPlanCode('a b')).toEqual({ ok: false, error: 'format' });
  });

  it('is filled in by the link in the email, and starts the plan', async () => {
    const changed = vi.fn();
    window.addEventListener('subscriptionUpdated', changed);
    apiRequest.mockResolvedValueOnce({ subscription: { productName: 'Pro Monthly', expiresAt: '2027-02-01T12:00:00Z' } });
    show(<PlanCodeForm />, '/account/subscription?code=PLAN-ABCD1234');
    expect(screen.getByLabelText('Did you get a code for a plan?')).toHaveValue('PLAN-ABCD1234');
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Pro Monthly is yours until');
    expect(apiRequest).toHaveBeenCalledWith('/payments/redeem-code', expect.objectContaining({ body: { discountCode: 'PLAN-ABCD1234' } }));
    expect(changed).toHaveBeenCalled();
    window.removeEventListener('subscriptionUpdated', changed);
  });

  it('says why it does not work', async () => {
    apiRequest.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'CODE_NEEDS_PLAN' }));
    show(<PlanCodeForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the code from your email.');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'HALF50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(await screen.findByText(/This is a discount code/)).toBeInTheDocument();
  });
});

describe('a refund', () => {
  const offer: RefundOffer = { possible: true, amount: 25, currency: 'EUR', invoice: 'BE-2027-0001', until: '2027-01-08T12:00:00Z' };

  it('can be asked for while the policy allows it', async () => {
    apiRequest.mockResolvedValueOnce({ data: offer }).mockResolvedValueOnce({ data: { ...offer, requestedAt: '2027-01-02T12:00:00Z' } });
    show(<RefundSection userId="u" />);
    expect(screen.getByTestId('refund-loading')).toBeInTheDocument();
    expect(await screen.findByText(/You can get €25.00 back until/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Why? (optional)'), { target: { value: 'Not for me' } });
    const mail = decodeURIComponent(screen.getByRole('link', { name: /Or email us: refunds@/ }).getAttribute('href') ?? '');
    expect(mail).toMatch(/^mailto:refunds@.+subject=Refund Request BE-2027-0001&body=[^]*Amount: 25.00 EUR[^]*Reason: Not for me$/);
    fireEvent.click(screen.getByRole('button', { name: 'Ask for my money back' }));
    expect(await screen.findByRole('status')).toHaveTextContent('You asked for €25.00 back');
    expect(apiRequest).toHaveBeenLastCalledWith('/payments/refund-request', expect.objectContaining({ body: { note: 'Not for me' } }));
    expect(screen.queryByRole('button', { name: 'Ask for my money back' })).toBeNull();
  });

  it('says why there is none', async () => {
    apiRequest.mockResolvedValue({ data: { ...offer, possible: false, reason: 'too_late' } });
    show(<RefundSection userId="u" />);
    await waitFor(() => expect(screen.getByText(/The time for a refund ended on/)).toBeInTheDocument());
    expect(screen.queryByRole('button')).toBeNull();
  });
});
