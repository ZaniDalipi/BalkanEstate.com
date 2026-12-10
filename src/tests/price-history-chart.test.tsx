/**
 * City price history chart — recorded vs estimated quarters
 *
 * Quarters BalkanEstate recorded itself are marked on the line and say so on
 * hover; estimated quarters say they are estimates. The running quarter is
 * shown as still in progress.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Render the English defaults with {{count}} filled in, so the text a reader sees is asserted.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string, options?: Record<string, unknown>) =>
      (fallback ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(options?.[name] ?? '')),
    i18n: { language: 'en' },
  }),
}));
import PriceHistoryChart from '../features/cities/components/PriceHistoryChart';
import type { QuarterlyPricePoint } from '../shared/types/cityInsights.types';

const point = (period: string, pricePerSqm: number, extra: Partial<QuarterlyPricePoint> = {}): QuarterlyPricePoint => {
  const [year, quarter] = period.split('-Q').map(Number);
  return { period, year, quarter, pricePerSqm, indexValue: pricePerSqm / 10, ...extra };
};

const history: QuarterlyPricePoint[] = [
  point('2026-Q1', 2000, { recorded: false, transactionVolume: 90 }),
  point('2026-Q2', 2100, { recorded: false, transactionVolume: 95 }),
  point('2026-Q3', 2200, { recorded: true, sampleCount: 6, complete: true }),
  point('2026-Q4', 2300, { recorded: true, sampleCount: 2, complete: false }),
];

/** Hover the chart at a fraction of its width (jsdom has no layout). */
function hoverAt(fraction: number) {
  const svg = document.querySelector('svg[viewBox]') as SVGSVGElement;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 760, height: 280, right: 760, bottom: 280, x: 0, y: 0, toJSON: () => ({}) });
  fireEvent.mouseMove(svg, { clientX: fraction * 760, clientY: 100 });
}

describe('PriceHistoryChart', () => {
  it('marks each recorded quarter and counts them in the footer', () => {
    render(<PriceHistoryChart history={history} dataSource="bis" fredUrl={null} city="Tirana" recordedQuarters={2} />);
    expect(screen.getAllByTestId('recorded-quarter')).toHaveLength(2);
    expect(screen.getByText('Quarters recorded: 2')).toBeInTheDocument();
  });

  it('shows a recorded quarter as recorded, with its readings and in-progress state', () => {
    render(<PriceHistoryChart history={history} dataSource="bis" fredUrl={null} city="Tirana" recordedQuarters={2} />);
    hoverAt(1);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('2026-Q4');
    expect(tooltip).toHaveTextContent('in progress');
    expect(tooltip).toHaveTextContent('Recorded by BalkanEstate');
    expect(tooltip).toHaveTextContent('Readings: 2');
    expect(tooltip).not.toHaveTextContent('transactions');
  });

  it('labels an estimated quarter as an estimate', () => {
    render(<PriceHistoryChart history={history} dataSource="bis" fredUrl={null} city="Tirana" recordedQuarters={2} />);
    hoverAt(0.05);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('2026-Q1');
    expect(tooltip).toHaveTextContent('Estimated');
    expect(tooltip).not.toHaveTextContent('Recorded by BalkanEstate');
  });

  it('shows no markers or recorded count when nothing is recorded yet', () => {
    const estimatedOnly = history.map((h) => ({ ...h, recorded: false }));
    render(<PriceHistoryChart history={estimatedOnly} dataSource="estimated" fredUrl={null} city="Tirana" />);
    expect(screen.queryAllByTestId('recorded-quarter')).toHaveLength(0);
    expect(screen.queryByText(/Quarters recorded/)).not.toBeInTheDocument();
  });
});
