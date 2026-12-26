import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { TrendSeries, ValuationV2 } from '../../../domain/valuationV2Types';
import { DISCLAIMER } from '../result/Disclaimer';
import { useEvidenceTiles } from '../result/useEvidenceTiles';
import { useFormat } from '../result/useFormat';
import { ReportComparables } from './ReportComparables';
import { ReportEstimate } from './ReportEstimate';
import { ReportGrid, ReportSection } from './ReportGrid';
import { ReportReasons } from './ReportReasons';
import { useReportFacts } from './useReportFacts';

/**
 * While a valuation is open, printing the page prints the report alone: the
 * app around it (menu, footer, banners, glass cards) is made for a screen.
 */
const PRINT_ONLY_REPORT = `
@media print {
  @page { size: A4; margin: 12mm; }
  html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; padding: 0 !important; margin: 0 !important; background: #fff !important; }
  body > * { display: none !important; }
  body > .valuation-report { display: block !important; }
}`;

const TREND_MONTHS = 12;

/** The valuation as an A4 document: seen only on paper or in the saved PDF. */
export const ValuationReport: React.FC<{ valuation: ValuationV2; trend?: TrendSeries }> = ({ valuation: v, trend }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const facts = useReportFacts(v);
  const evidence = useEvidenceTiles(v);
  const months = trend && trend.points.length >= 4 ? trend.points.slice(-TREND_MONTHS) : [];
  return createPortal(
    <article className="valuation-report hidden bg-white font-sans text-neutral-900 print:block" data-testid="valuation-report">
      <style>{PRINT_ONLY_REPORT}</style>
      <header className="flex items-end justify-between gap-4 border-b-2 border-blue-800 pb-2">
        <div>
          <p className="text-[9pt] font-bold text-blue-800">BalkanEstateAI</p>
          <h1 className="text-[16pt] font-extrabold leading-tight">{t('v2.report.title', 'Property valuation report')}</h1>
        </div>
        <p className="text-right text-[8pt] leading-snug text-neutral-700">
          {t('v2.evidence.calculated', 'Calculated')}: {f.date(v.calculatedAt)}<br />
          {t('v2.report.reference', 'Reference')}: {v.id}
        </p>
      </header>
      <ReportEstimate valuation={v} />
      <ReportSection title={t('v2.report.property', 'The property')}><ReportGrid facts={facts} /></ReportSection>
      <ReportSection title={t('v2.evidence.title', 'Evidence quality')}>
        <ReportGrid facts={[[t('v2.evidence.title', 'Evidence quality'), t(`v2.quality.${v.evidence.quality}`, v.evidence.quality)], ...evidence]} />
      </ReportSection>
      <ReportComparables items={v.comparables} />
      {months.length > 0 && (
        <ReportSection title={t('v2.trend.title', 'Local asking-price trend')}>
          <ReportGrid facts={months.map((p) => [p.period, t('v2.result.perSqm', '{{value}} per m²', { value: f.eur(p.medianPricePerSqm) })])} />
        </ReportSection>
      )}
      <ReportReasons valuation={v} />
      <footer className="mt-4 break-inside-avoid border-t border-neutral-300 pt-2 text-[7.5pt] leading-snug text-neutral-600">
        <p>{t('v2.disclaimer', DISCLAIMER)}</p>
        <p className="mt-1">balkanestateai.com · {t('v2.evidence.model', 'Method version {{version}}', { version: v.modelVersion })}</p>
      </footer>
    </article>,
    document.body,
  );
};
