/**
 * Characterization tests for the calculators, written before the P3-B3 move and
 * kept unchanged after it. They pin the figures a visitor sees for fixed inputs,
 * through the feature's public entries only.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { MortgageCalculator, RentVsBuyCalculator } from '@/src/features/calculators';
import MortgageCalculatorPage from '@/src/features/calculators/MortgageCalculatorPage.page';

vi.mock('@/components/shared/Footer', () => ({ default: () => null }));

/** The visible text, whitespace collapsed: what the snapshot compares. */
const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { cb(0); return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('MortgageCalculator', () => {
  it.each([
    ['MK', 100000], ['AL', 250000], ['HR', 480000], ['XK', 75000], ['GR', 1200000],
  ])('shows the same figures for %s at %i €', (country, price) => {
    const { container } = render(<MortgageCalculator propertyPrice={price} country={country} />);
    expect(textOf(container)).toMatchSnapshot();
  });

  it('recomputes when the rate and term change', () => {
    const { container } = render(<MortgageCalculator propertyPrice={200000} country="MK" />);
    const rate = container.querySelector('input[inputmode="decimal"], input#interestRate, input[name="interestRate"]') as HTMLInputElement | null
      ?? (screen.getAllByRole('textbox').find(i => /\d/.test((i as HTMLInputElement).value)) as HTMLInputElement);
    fireEvent.change(rate, { target: { value: '6.25' } });
    const term = screen.getAllByRole('button').find(b => /^20/.test(textOf(b)));
    if (term) fireEvent.click(term);
    expect(textOf(container)).toMatchSnapshot();
  });
});

describe('RentVsBuyCalculator', () => {
  it.each([
    ['XK', 200000], ['MK', 90000], ['HR', 650000],
  ])('shows the same verdict and totals for %s at %i €', (country, price) => {
    const { container } = render(<RentVsBuyCalculator propertyPrice={price} country={country} />);
    act(() => { vi.advanceTimersByTime(400); });
    expect(textOf(container)).toMatchSnapshot();
  });

  it('recomputes from a typed rent', () => {
    const { container } = render(<RentVsBuyCalculator propertyPrice={200000} country="XK" />);
    const rent = screen.getAllByRole('spinbutton')[0];
    fireEvent.change(rent, { target: { value: '1500' } });
    act(() => { vi.advanceTimersByTime(400); });
    expect(textOf(container)).toMatchSnapshot();
  });
  it('opens the advanced settings, flags an invalid value and recomputes from them', () => {
    const { container } = render(<RentVsBuyCalculator propertyPrice={200000} country="XK" />);
    fireEvent.click(screen.getByRole('button', { name: /advanced/i }));
    act(() => { vi.advanceTimersByTime(400); });
    expect(textOf(container)).toMatchSnapshot('advanced open');
    expect([...container.querySelectorAll('input[type="number"]')].map(i => [i.id, (i as HTMLInputElement).placeholder])).toMatchSnapshot('advanced fields');
    const inputs = [...container.querySelectorAll('input[type="number"]')] as HTMLInputElement[];
    fireEvent.change(inputs[1], { target: { value: '150' } });
    expect(textOf(container)).toContain('calculators:common.invalidValue');
    fireEvent.change(inputs[1], { target: { value: '30' } });
    fireEvent.change(inputs[2], { target: { value: '4.5' } });
    fireEvent.change(inputs[inputs.length - 1], { target: { value: '2' } });
    act(() => { vi.advanceTimersByTime(400); });
    expect(textOf(container)).not.toContain('calculators:common.invalidValue');
    expect(textOf(container)).toMatchSnapshot('advanced changed');
  });
});

describe('MortgageCalculatorPage', () => {
  it('shows the calculator after a valid price, and an inline error for a too-low one', () => {
    const { container } = render(
      <HelmetProvider><MemoryRouter><MortgageCalculatorPage /></MemoryRouter></HelmetProvider>,
    );
    expect(textOf(container)).toMatchSnapshot('initial');
    const form = container.querySelector('form')!;
    const price = form.querySelector('input') as HTMLInputElement;
    fireEvent.change(price, { target: { value: '500' } });
    fireEvent.submit(form);
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    fireEvent.change(price, { target: { value: '150000' } });
    fireEvent.submit(form);
    act(() => { vi.advanceTimersByTime(400); });
    expect(textOf(container)).toMatchSnapshot('calculated');
  });
});
