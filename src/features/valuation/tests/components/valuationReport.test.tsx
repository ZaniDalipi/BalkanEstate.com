import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import type { ValuationV2 } from '../../domain/valuationV2Types';
import { ResultActions } from '../../presentation/components/result/ResultActions';
import { ValuationReport } from '../../presentation/components/report/ValuationReport';
import { printAs } from '../../presentation/printAs';

const NONE = {
  id: 'run-1', calculatedAt: '2026-12-26T10:00:00Z', address: 'Makedonija 12', countryCode: 'MK', cityName: 'Skopje', locationPrecision: 'neighbourhood',
  subjectType: 'apartment', areaSqm: 68, input: { location: { neighbourhood: 'Centar' }, details: { areaSqm: 68, bedrooms: 2 } },
  status: 'INSUFFICIENT_DATA', estimate: null, modelVersion: '2', comparables: [], factors: { positive: [], negative: [] },
  evidence: { quality: 'insufficient', independentCount: 1, transactionShare: 0, dominantCategory: null, searchRadiusM: 5000, ringReached: null, newestObservation: null, oldestObservation: null },
  limitations: ['FEW_COMPARABLES'], missingInformation: ['views'],
} as unknown as ValuationV2;
const FULL = {
  ...NONE, status: 'ASKING_PRICE_ESTIMATE', estimate: { value: 104500, low: 93000, high: 117000, ppsqm: 1537, rangeKind: 'comparable_dispersion' },
  comparables: ['a', 'b'].map((id) => ({ id, category: 'ACTIVE_LISTING', priceEur: 92000, areaSqm: 60, ppsqm: 1533, distanceM: 200, observedAt: '2026-10-01', bedrooms: null, yearBuilt: null })),
} as unknown as ValuationV2;

const report = () => within(screen.getByTestId('valuation-report'));

describe('printed valuation report', () => {
  it('holds the property, the evidence and why there is no figure', () => {
    render(<ValuationReport valuation={NONE} />);
    expect(screen.getByTestId('valuation-report').parentElement).toBe(document.body);
    for (const text of ['Makedonija 12', 'Centar', 'Skopje', '68 m²', 'v2.none.title', 'v2.limitations.FEW_COMPARABLES']) {
      expect(report().getByText(text)).toBeInTheDocument();
    }
    expect(report().queryByRole('table')).not.toBeInTheDocument();
  });

  it('holds the estimate and a row for every comparable', () => {
    render(<ValuationReport valuation={FULL} />);
    expect(report().getByText(/104[.,\s]?500/)).toBeInTheDocument();
    expect(report().getAllByRole('row', { hidden: true })).toHaveLength(3);
  });
});

describe('Download PDF', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('suggests the report name while printing, then puts the page title back', () => {
    document.title = 'Valuation';
    let during = '';
    vi.stubGlobal('print', () => { during = document.title; });
    expect(printAs('Report Skopje')).toBe(true);
    window.dispatchEvent(new Event('afterprint'));
    expect([during, document.title]).toEqual(['Report Skopje', 'Valuation']);
  });

  it('says so when the browser cannot print', () => {
    const none = () => undefined;
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ResultActions valuationId="run-1" signedIn={false} recalculating={false} onRecalculate={none} onNew={none} onDelete={none} onPrint={() => false} />
      </QueryClientProvider>,
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'v2.actions.pdf' }));
    expect(screen.getByRole('alert')).toHaveTextContent('v2.actions.pdfError');
  });
});
