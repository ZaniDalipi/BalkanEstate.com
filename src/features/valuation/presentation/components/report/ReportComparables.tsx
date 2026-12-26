import React from 'react';
import { useTranslation } from 'react-i18next';
import { approxDistance } from '../../../domain/resultPresentation';
import type { ComparableV2 } from '../../../domain/valuationV2Types';
import { CATEGORY_LABELS } from '../result/useEvidenceTiles';
import { useFormat } from '../result/useFormat';
import { ReportSection } from './ReportGrid';

const CELL = 'border border-neutral-300 px-1.5 py-1 align-top';

/** Every comparable on one line. The head repeats on each page. */
export const ReportComparables: React.FC<{ items: ComparableV2[] }> = ({ items }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  if (items.length === 0) return null;
  const heads = [
    '#', t('v2.report.source', 'Source'), t('v2.report.price', 'Price'), t('v2.report.area', 'Area'), t('v2.report.perSqm', 'Price per m²'),
    t('v2.fields.bedrooms', 'Bedrooms'), t('v2.fields.yearBuilt', 'Year built'), t('v2.report.distance', 'Distance'), t('v2.report.date', 'Date'),
  ];
  return (
    <ReportSection title={t('v2.comparables.title', 'Comparable properties')}>
      <table className="w-full border-collapse text-left text-[8pt] leading-tight text-neutral-900">
        <thead>
          <tr>{heads.map((head) => <th key={head} scope="col" className={`${CELL} font-semibold text-neutral-600`}>{head}</th>)}</tr>
        </thead>
        <tbody>
          {items.map((c, i) => (
            <tr key={c.id} className="break-inside-avoid">
              <td className={CELL}>{i + 1}</td>
              <td className={CELL}>{t(`v2.categories.${c.category}`, CATEGORY_LABELS[c.category])}</td>
              <td className={`${CELL} whitespace-nowrap font-semibold`}>{f.eur(c.priceEur)}</td>
              <td className={`${CELL} whitespace-nowrap`}>{c.areaSqm} m²</td>
              <td className={`${CELL} whitespace-nowrap`}>{f.eur(c.ppsqm)}</td>
              <td className={CELL}>{c.bedrooms ?? '—'}</td>
              <td className={CELL}>{c.yearBuilt ?? '—'}</td>
              <td className={`${CELL} whitespace-nowrap`}>{approxDistance(c.distanceM) ?? '—'}</td>
              <td className={`${CELL} whitespace-nowrap`}>{f.date(c.transactionDate ?? c.observedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[7.5pt] text-neutral-600">{t('v2.comparables.privacy', 'Positions are approximate to protect owners’ privacy. Asking prices are not sale prices.')}</p>
    </ReportSection>
  );
};
