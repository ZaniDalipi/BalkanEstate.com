/**
 * Characterization tests for the calculators, written before the P3-B3 move and
 * kept unchanged after it. They pin the figures a visitor sees for fixed inputs,
 * through the feature's public entries only. (The mortgage calculator and its
 * page were removed on main in favour of the financing feature.)
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { RentVsBuyCalculator } from '@/src/features/calculators';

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
