import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ListingFinancing from '../presentation/components/ListingFinancing';
import HomeFinancingPage from '../presentation/pages/HomeFinancingPage';

vi.mock('@/src/shared/components/marketing', () => ({ trackEvent: vi.fn() }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/src/shared/components/seo', () => ({ SEO: () => null }));

const listing = { id: 'p1', price: 132000, currency: 'EUR', country: 'Greece' };
const open = (id: string) => {
  const button = screen.getByRole('button', { name: new RegExp(`financing\\.options\\.${id}\\.title`) });
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  return screen.getByRole('region', { name: new RegExp(`financing\\.options\\.${id}\\.title`) });
};

describe('Explore financing options', () => {
  it('keeps every advanced tool closed until asked for', () => {
    render(<ListingFinancing listing={listing} />);
    const buttons = screen.getAllByRole('button', { expanded: false });
    expect(buttons.length).toBeGreaterThanOrEqual(9);
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('compares periods and applies one to the calculator', async () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('compare');
    const rows = within(panel).getAllByRole('row');
    expect(rows).toHaveLength(6);
    expect(within(panel).getByText('€739.45')).toBeInTheDocument();
    fireEvent.click(within(rows[2]).getByRole('button'));
    expect(await screen.findByText('€739', {}, { timeout: 1500 })).toBeInTheDocument();
  });

  it('recalculates after the fixed period from the balance still owed', async () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('structure');
    fireEvent.click(within(panel).getByRole('button', { name: 'financing.structure.mixed' }));
    // Fixed-period chips are 1, 3, 5, 7, 10, 15 years: pick 10.
    fireEvent.click(within(panel).getAllByRole('button', { name: 'financing.term.nYears' })[4]);
    await userEvent.type(within(panel).getByLabelText('financing.structure.laterRate'), '5');
    expect(within(panel).getByText('€73,092.10')).toBeInTheDocument();
    expect(within(panel).getByText('€578.01')).toBeInTheDocument();
    expect(within(panel).getByText('€59,860')).toBeInTheDocument();
  });

  it('stress-tests a +1 pp rise from the first payment', () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('stress');
    expect(within(panel).getAllByText('€511.82').length).toBeGreaterThan(0);
    expect(within(panel).getAllByText('€569.12').length).toBeGreaterThan(0);
  });

  it('handles zero income in the budget check', () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('afford');
    expect(within(panel).getByText('financing.afford.needIncome')).toBeInTheDocument();
  });

  it('adds an upfront expense to the cash needed, not to the loan', async () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('costs');
    fireEvent.click(within(panel).getByRole('checkbox', { name: 'financing.expenses.items.notary' }));
    await userEvent.type(within(panel).getByLabelText('financing.expenses.amount'), '1500');
    expect(within(panel).getByText('€27,900')).toBeInTheDocument();
    expect(screen.getAllByText('€105,600').length).toBeGreaterThan(0);
  });

  it('caps an early repayment larger than the loan', async () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('early');
    await userEvent.type(within(panel).getByLabelText('financing.early.oneTime'), '1000000');
    await userEvent.clear(within(panel).getByLabelText('financing.early.oneTimeYear'));
    await userEvent.type(within(panel).getByLabelText('financing.early.oneTimeYear'), '1');
    expect(within(panel).getAllByRole('cell').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity|−€|-€/);
  });

  it('shows a 25-year schedule by year and 300 payments by month', async () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('schedule');
    const table = () => within(panel).getByRole('region', { name: 'financing.schedule.title' });
    expect(within(table()).getAllByRole('row')).toHaveLength(26);
    fireEvent.click(within(panel).getByRole('button', { name: 'financing.schedule.monthly' }));
    expect(within(await within(panel).findByRole('region', { name: 'financing.schedule.title' }, { timeout: 1500 })).getAllByRole('row')).toHaveLength(301);
    expect(within(panel).getByRole('button', { name: 'financing.schedule.csv' })).toBeInTheDocument();
  });

  it('compares a user-entered offer and labels it as such', () => {
    render(<ListingFinancing listing={listing} />);
    const panel = open('offers');
    expect(within(panel).getByText(/financing\.offers\.userEntered/)).toBeInTheDocument();
    expect(within(panel).getAllByText('€511.82').length).toBeGreaterThan(0);
  });
});

describe('standalone page', () => {
  it('pre-fills from a shared link with non-sensitive values only', () => {
    render(<MemoryRouter initialEntries={['/mortgage-calculator?fp=200000&fd=25&fy=30&fr=4']}><HomeFinancingPage /></MemoryRouter>);
    expect((screen.getByLabelText('financing.price.label') as HTMLInputElement).value).toBe('200,000');
    expect((screen.getByLabelText('financing.term.label') as HTMLInputElement).value).toBe('30');
  });
  it('lets the user choose a market without changing the currency', () => {
    render(<MemoryRouter><HomeFinancingPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('financing.country.label'), { target: { value: 'AL' } });
    expect(screen.getByText('€512')).toBeInTheDocument();
    expect(screen.getByText('Bank of Albania')).toBeInTheDocument();
  });
});
