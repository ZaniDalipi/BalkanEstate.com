import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { GLASS_CARD } from '../styles';
import { useReasonLabels } from './useReasonLabels';

/** Why the figure is what it is: measured factors, honest limitations, what would sharpen it. */
export const FactorsPanel: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const { factors, limitations, missing } = useReasonLabels(v);
  return (
    <section className={`${GLASS_CARD} space-y-5 p-5 sm:p-6`} aria-labelledby="v2-why-title">
      <h3 id="v2-why-title" className="text-base font-bold text-neutral-900">{t('v2.why.title', 'How we reached this')}</h3>
      <p className="text-sm leading-relaxed text-neutral-700">
        {t('v2.why.method', 'We compared your property with similar properties nearby, giving more weight to those that are closer, more similar in type and size, more reliable as evidence and more recent. Unusual prices were checked and limited, not silently dropped.')}
      </p>
      {factors.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-neutral-800">{t('v2.why.factors', 'Features measured in this local market')}</h4>
          <ul className="mt-2 space-y-1.5">
            {factors.map((f) => (
              <li key={f.code} className="flex justify-between gap-3 text-sm">
                <span className="text-neutral-700">{f.label}</span>
                <span className={`font-semibold tabular-nums ${f.effectPct >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>{f.effect}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {limitations.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-neutral-800">{t('v2.why.limitations', 'Limitations')}</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
            {limitations.map((label) => <li key={label}>{label}</li>)}
          </ul>
        </div>
      )}
      {missing.length > 0 && (
        <div className="rounded-2xl bg-sky-50/70 p-4 ring-1 ring-sky-100">
          <h4 className="text-sm font-semibold text-sky-900">{t('v2.why.missing', 'Adding these could make the estimate more precise')}</h4>
          <p className="mt-1 text-sm text-sky-900/80">{missing.join(' · ')}</p>
        </div>
      )}
    </section>
  );
};
