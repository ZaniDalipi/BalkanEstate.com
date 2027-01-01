/** Admin › Invoices & codes: writing an invoice, marking it paid, refunding it, and free codes. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { INVOICE_CHECKS, isIban, problemsWith, readAmount, refundChecks, SELLER_CHECKS, today } from '../domain/fields';
import { isOverdue, type Invoice } from '../domain/invoice';

vi.unmock('react-i18next');
const { apiRequest, blobRequest } = vi.hoisted(() => ({ apiRequest: vi.fn(), blobRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest, blobRequest }));
vi.mock('@/src/shared/utils/pwa', async (original) => ({ ...(await original<object>()), saveImage: vi.fn() }));
vi.mock('@/src/features/admin/hooks/useAdminData', () => ({
  useProducts: () => ({ data: [{ productId: 'pro_monthly', name: 'Pro Monthly', tier: 'pro', billingPeriod: 'monthly', price: 25, isActive: true }] }),
}));
const { InvoicesAdmin } = await import('../index');

const invoice = (more: Partial<Invoice> = {}): Invoice => ({
  id: 'i1', number: 'BE-2027-0001', status: 'open', customer: { name: 'Ana', email: 'ana@example.com' }, planName: 'Pro Monthly', amount: 25, currency: 'EUR',
  issuedAt: '2027-01-01T10:00:00Z', dueAt: '2099-01-15T10:00:00Z', ...more,
});
const code = 'PLAN-ABCD1234';
const paid = (more: Partial<Invoice> = {}) => invoice({ status: 'paid', paidOn: '2027-01-02T00:00:00Z', code, ...more });

type Options = { method?: string; body?: Record<string, unknown> };
let list: Invoice[];
let seller: object | null;
let change: (path: string, options: Options) => unknown;
const sent = () => apiRequest.mock.calls.filter(([, options]) => (options as Options)?.method === 'POST') as [string, Options][];
const show = (address = '/en/admin/invoices') => render(
  <QueryClientProvider client={createTestQueryClient()}><MemoryRouter initialEntries={[address]}><InvoicesAdmin /></MemoryRouter></QueryClientProvider>,
);
const press = (name: string | RegExp, within_: ReturnType<typeof within> = screen) => fireEvent.click(within_.getByRole('button', { name }));
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('the rules of the forms', () => {
  it('reads amounts with a dot or a comma', () => {
    expect(['25', '25.5', '25,50', '', '-1', '1.234', 'x'].map(readAmount)).toEqual([25, 25.5, 25.5, null, null, null, null]);
  });
  it('finds a wrong IBAN digit', () => {
    expect(isIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(isIban('DE89 3704 0044 0532 0130 01')).toBe(false);
  });
  it('names what is missing or wrong', () => {
    const { name, email, dueDays, paidOn } = INVOICE_CHECKS;
    expect(problemsWith({ name: '', email: 'x', dueDays: '91', paidOn: '2999-01-01' }, { name, email, dueDays, paidOn })).toEqual({ name: 'required', email: 'email', dueDays: 'days', paidOn: 'date' });
    expect(paidOn(today())).toBeNull();
    expect(problemsWith({ askedOn: today(), amount: '26', reason: 'ab' }, refundChecks(25))).toEqual({ amount: 'tooMuch', reason: 'short' });
    expect(['0', '18', '31'].map(SELLER_CHECKS.vatRate)).toEqual([null, null, 'percent']);
  });
  it('knows when an open invoice is late', () => {
    expect(isOverdue(invoice({ dueAt: '2020-01-01T00:00:00Z' }))).toBe(true);
    expect(isOverdue(paid({ dueAt: '2020-01-01T00:00:00Z' }))).toBe(false);
  });
});

describe('Invoices & codes', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => {
    list = [invoice()];
    seller = { companyName: 'Balkan Estate' };
    change = () => ({ invoice: paid(), mailed: 'not_asked' });
    blobRequest.mockReset().mockResolvedValue({ blob: new Blob(['%PDF-']) });
    apiRequest.mockReset().mockImplementation(async (path: string, options: Options = {}) => {
      if (options.method) return change(path, options);
      if (path.endsWith('/seller')) return { seller };
      return { items: path.includes('free-codes') ? [] : list, total: list.length, page: 1, pageSize: 20 };
    });
  });

  describe('when the server does not give the list', () => {
    const failing = (error: () => Error) => apiRequest.mockImplementation(async () => { throw error(); });
    const answered = (statusCode: number) => () => Object.assign(new Error('no'), { statusCode });
    it.each([
      ['an older server', answered(404), /older version.*Restart or update the server/],
      ['an account without the right', answered(403), /may not see invoices/],
      ['a server with a problem', answered(500), /server does not answer/],
      ['no connection', () => new TypeError('Failed to fetch'), /server does not answer/],
    ])('names the reason: %s', async (_who, error, text) => {
      failing(error);
      show();
      expect(await screen.findByRole('alert')).toHaveTextContent(text);
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(screen.getByRole('button', { name: 'New invoice' })).toBeDisabled();
    });

    it.each(['All', 'Waiting for payment', 'Paid', 'Refunded', 'Cancelled'])('works again after "Try again", with %s chosen', async (filter) => {
      const works = apiRequest.getMockImplementation()!;
      failing(answered(404));
      show();
      fireEvent.click(screen.getByRole('button', { name: filter }));
      const again = await screen.findByRole('button', { name: 'Try again' });
      apiRequest.mockImplementation(works);
      fireEvent.click(again);
      expect(await screen.findByText('BE-2027-0001')).toBeInTheDocument();
      await waitFor(() => expect(screen.getByRole('button', { name: 'New invoice' })).toBeEnabled());
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('offers to try again when only the company details are missing', async () => {
      const works = apiRequest.getMockImplementation()!;
      apiRequest.mockImplementation(async (path: string, options?: Options) => { if (path.endsWith('/seller')) throw answered(500)(); return works(path, options); });
      show();
      expect(await screen.findByText('BE-2027-0001')).toBeInTheDocument();
      const again = await screen.findByRole('button', { name: 'Try again' });
      apiRequest.mockImplementation(works);
      fireEvent.click(again);
      await waitFor(() => expect(screen.getByRole('button', { name: 'New invoice' })).toBeEnabled());
    });

    it.each(['codes', 'company'])('says so on the %s tab too', async (tab) => {
      failing(answered(404));
      show(`/en/admin/invoices?tab=${tab}`);
      expect(await screen.findByRole('alert')).toHaveTextContent(/older version/);
    });
  });

  it('asks the server for the chosen status only', async () => {
    show();
    await screen.findByRole('listitem');
    press('Waiting for payment');
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/admin/invoices?page=1&status=open', { requiresAuth: true }));
  });

  it('asks for the company details before the first invoice', async () => {
    seller = null;
    list = [];
    show();
    expect(screen.getByTestId('list-loading')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Enter details' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New invoice' })).toBeNull();
    expect(await screen.findByText('No invoices yet.')).toBeInTheDocument();
  });

  it('writes an invoice with the price of the plan, sends nothing, and offers the PDF', async () => {
    change = () => ({ invoice: invoice(), mailed: 'not_asked' });
    show();
    await waitFor(() => expect(screen.getByRole('button', { name: 'New invoice' })).toBeEnabled());
    press('New invoice');
    const dialog = within(screen.getByRole('dialog'));
    press('Create invoice', dialog);
    expect(dialog.getAllByRole('alert').length).toBeGreaterThanOrEqual(3);
    expect(sent()).toHaveLength(0);
    type(/Customer name/, 'Ana');
    type(/^Email\*?$/, 'ana@example.com');
    type(/^Plan$/, 'pro_monthly');
    expect(screen.getByLabelText(/Amount to pay/)).toHaveValue('25');
    press('Create invoice', dialog);
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toEqual(['/admin/invoices', expect.objectContaining({ body: { name: 'Ana', email: 'ana@example.com', productId: 'pro_monthly', amount: 25, dueDays: 14 } })]);
    expect(await screen.findByText(/Nothing was sent to the customer/)).toBeInTheDocument();
    press('Download PDF');
    await waitFor(() => expect(blobRequest).toHaveBeenCalledWith('/admin/invoices/i1/pdf?document=invoice', { method: 'GET' }));
    expect(sent()).toHaveLength(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('emails only when that button is pressed, and says when it failed', async () => {
    change = () => ({ invoice: invoice(), mailed: 'failed' });
    show();
    press('Email invoice', within(await screen.findByRole('listitem')));
    expect(await screen.findByText(/did not go out/)).toBeInTheDocument();
    expect(sent()[0][0]).toBe('/admin/invoices/i1/send');
  });

  it('asks before closing a form somebody typed in', async () => {
    show();
    await waitFor(() => expect(screen.getByRole('button', { name: 'New invoice' })).toBeEnabled());
    press('New invoice');
    type(/Customer name/, 'Ana');
    press('Close');
    expect(screen.getByText('Discard Changes?')).toBeInTheDocument();
    press('Keep Editing');
    expect(screen.getByLabelText(/Customer name/)).toHaveValue('Ana');
  });

  it('marks it as paid and shows the code', async () => {
    show();
    press('Mark as paid', within(await screen.findByRole('listitem')));
    press('Mark as paid', within(screen.getByRole('dialog')));
    expect(await screen.findByText(/Nothing was sent to the customer/)).toBeInTheDocument();
    expect(screen.getByText(code)).toBeInTheDocument();
    expect(sent()[0]).toEqual(['/admin/invoices/i1/paid', expect.objectContaining({ body: { paidOn: today() } })]);
  });

  it('refunds outside the policy only on purpose', async () => {
    list = [paid({ plan: { startedAt: '2027-01-02T00:00:00Z', refundRequestedAt: '2027-01-20T00:00:00Z', refundNote: 'Too expensive', refundPossible: false, noRefund: 'too_late' } })];
    change = (_path, { body }) => {
      if (!body?.outsidePolicy) throw Object.assign(new Error('no'), { code: 'OUTSIDE_POLICY', statusCode: 409 });
      return { invoice: paid({ status: 'refunded' }), mailed: 'sent' };
    };
    show();
    expect(await screen.findByText(/Too expensive/)).toBeInTheDocument();
    press('Answer the refund');
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText(/The time for a refund is over/)).toBeInTheDocument();
    press('Refund and end the plan', dialog);
    expect(await dialog.findByText(/Tick the box to refund it anyway/)).toBeInTheDocument();
    fireEvent.click(dialog.getByLabelText('Refund it anyway'));
    press('Refund and end the plan', dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()[1][1].body).toEqual({ amount: 25, reason: 'Too expensive', outsidePolicy: true });
  });

  it('goes by the day their email arrived', async () => {
    list = [paid({ plan: { startedAt: '2026-12-20T00:00:00Z', refundPossible: false, refundUntil: '2026-12-27T00:00:00Z', noRefund: 'too_late' } })];
    change = () => ({ invoice: paid({ status: 'refunded' }), mailed: 'not_asked' });
    show();
    press('Refund', within(await screen.findByRole('listitem')));
    expect(screen.getByLabelText('Refund it anyway')).toBeInTheDocument();
    type(/Asked for it on/, '2026-12-27');
    expect(screen.queryByLabelText('Refund it anyway')).toBeNull();
    expect(screen.getByText(/The refund policy covers this payment until/)).toBeInTheDocument();
    type(/Reason/, 'By email');
    press('Refund and end the plan');
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0][1].body).toEqual({ askedOn: '2026-12-27', amount: 25, reason: 'By email' });
  });

  it('makes a free code to copy', async () => {
    change = () => ({ code: { id: 'c', code, to: { name: 'Ana', email: 'ana@example.com' }, planName: 'Pro Monthly', validUntil: '2099-01-01', state: 'ready' }, mailed: 'not_asked' });
    show('/en/admin/invoices?tab=codes');
    press('New free code');
    type(/^Name/, 'Ana');
    type(/^Email\*?$/, 'ana@example.com');
    type(/^Plan$/, 'pro_monthly');
    press('Create code');
    expect(await screen.findByText(/Nothing was sent to the customer/)).toBeInTheDocument();
    expect(screen.getByText(code)).toBeInTheDocument();
    expect(sent()[0][0]).toBe('/admin/invoices/free-codes');
  });
});
