import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ResidenceInquiryForm } from './ResidenceInquiryForm';

vi.mock('react-i18next', async () => (await import('../../explorer/__tests__/i18nMock')).default);
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: null } }),
}));
const api = vi.hoisted(() => ({ sendResidenceInquiry: vi.fn() }));
vi.mock('../../../../../data/developmentsApi', () => ({ sendResidenceInquiry: (...a: unknown[]) => api.sendResidenceInquiry(...a) }));

const types = [
  { beds: 0, total: 2, available: 1, area: null, priceFrom: null, plan: null },
  { beds: 2, total: 5, available: 3, area: null, priceFrom: null, plan: null },
];

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <ResidenceInquiryForm slug="vardar" name="Vardar Gardens" types={types} phone="+389 70 123 456" />
    </QueryClientProvider>
  );
const fill = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  // A fresh mock each test: mockReset would keep the last test's rejected promise around.
  api.sendResidenceInquiry = vi.fn();
});

describe('ResidenceInquiryForm', () => {
  it('offers the sales number under the button for buyers who would rather talk', () => {
    mount();
    expect(screen.getByText('Prefer to talk?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call +389 70 123 456' })).toHaveAttribute('href', 'tel:+38970123456');
  });

  it('sends the inquiry with the type asked about, then thanks the buyer', async () => {
    api.sendResidenceInquiry.mockResolvedValue({ message: 'ok' });
    mount();
    expect(screen.getByLabelText('Message')).toHaveValue(
      'Hello, I am interested in Vardar Gardens. Please send me the price list and the homes that are still available.'
    );
    fill(/^Name/, 'Ana Buyer');
    fill(/^Email/, 'ana@example.com');
    fireEvent.change(screen.getByLabelText('Interested in'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send inquiry' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('your inquiry was sent'));
    // After sending, the number is still offered for a faster answer.
    expect(screen.getByRole('status')).toHaveTextContent('Need an answer sooner?');
    expect(screen.getByRole('link', { name: 'Call +389 70 123 456' })).toHaveAttribute('href', 'tel:+38970123456');
    expect(api.sendResidenceInquiry).toHaveBeenCalledWith('vardar', expect.objectContaining({ name: 'Ana Buyer', email: 'ana@example.com', bedrooms: 2 }));
  });

  it('shows the reason next to each refused field and sends nothing', () => {
    mount();
    fill(/^Email/, 'not-an-email');
    fireEvent.click(screen.getByRole('button', { name: 'Send inquiry' }));
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^Email/)).toHaveAccessibleDescription('explorer.inquiry.errors.invalid');
    expect(api.sendResidenceInquiry).not.toHaveBeenCalled();
  });

  it('puts a server refusal next to its field', async () => {
    api.sendResidenceInquiry.mockRejectedValue(Object.assign(new Error('bad'), { statusCode: 400, details: { code: 'PHONE_INVALID', details: { field: 'phone' } } }));
    mount();
    fill(/^Name/, 'Ana Buyer');
    fill(/^Email/, 'ana@example.com');
    fill(/^Phone/, '+389 70 000 000');
    fireEvent.click(screen.getByRole('button', { name: 'Send inquiry' }));
    await waitFor(() => expect(screen.getByLabelText(/^Phone/)).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid phone number/);
  });

  it('says why when the refusal belongs to no field, and keeps what was typed', async () => {
    api.sendResidenceInquiry.mockRejectedValue(Object.assign(new Error('rate'), { statusCode: 429, details: {} }));
    mount();
    fill(/^Name/, 'Ana Buyer');
    fill(/^Email/, 'ana@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Send inquiry' }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Ana Buyer');
  });
});
