import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { useReasonLabels } from '../result/useReasonLabels';
import { ReportGrid, ReportSection } from './ReportGrid';

/** How the result was reached, what limits it, and what would sharpen it. */
export const ReportReasons: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const { factors, limitations, missing } = useReasonLabels(v);
  return (
    <>
      {factors.length > 0 && (
        <ReportSection title={t('v2.why.factors', 'Features measured in this local market')}>
          <ReportGrid facts={factors.map(({ label, effect }) => [label, effect])} />
        </ReportSection>
      )}
      <ReportSection title={t('v2.why.title', 'How we reached this')}>
        <p className="text-[8.5pt] leading-snug text-neutral-800">
          {t('v2.why.method', 'We compared your property with similar properties nearby, giving more weight to those that are closer, more similar in type and size, more reliable as evidence and more recent. Unusual prices were checked and limited, not silently dropped.')}
        </p>
        {limitations.length > 0 && (
          <div className="mt-2 break-inside-avoid text-[8.5pt] text-neutral-800">
            <h3 className="font-bold">{t('v2.why.limitations', 'Limitations')}</h3>
            <ul className="list-disc pl-4">{limitations.map((label) => <li key={label}>{label}</li>)}</ul>
          </div>
        )}
        {missing.length > 0 && (
          <p className="mt-2 text-[8.5pt] text-neutral-800"><b>{t('v2.why.missing', 'Adding these could make the estimate more precise')}:</b> {missing.join(', ')}</p>
        )}
      </ReportSection>
    </>
  );
};
