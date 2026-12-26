import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { useNoEstimateText } from '../result/useNoEstimateText';
import { useFormat } from '../result/useFormat';
import { STATUS_TEXT } from '../result/StatusBadge';

/** The answer first: the figure and its range, or plainly why there is none. */
export const ReportEstimate: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const none = useNoEstimateText(v.status);
  const e = v.estimate;
  const range = e && `${f.eur(e.low)} – ${f.eur(e.high)}`;
  return (
    <div className="mt-3 break-inside-avoid border-2 border-blue-800 px-4 py-3">
      <p className="text-[8pt] font-semibold text-blue-800">{t(`v2.status.${v.status}`, STATUS_TEXT[v.status])}</p>
      {e ? (
        <>
          <p className="mt-1 text-[9pt] text-neutral-700">
            {e.value !== null ? t('v2.result.estimatedValue', 'Estimated market value') : t('v2.result.likelyRange', 'Likely price range')}
          </p>
          <p className="text-[22pt] font-extrabold leading-tight text-neutral-900">{e.value !== null ? f.eur(e.value) : range}</p>
          <p className="mt-0.5 text-[9.5pt] font-semibold text-neutral-800">
            {e.value !== null && <>{t('v2.result.likelyRange', 'Likely price range')}: {range} · </>}
            {t('v2.result.perSqm', '{{value}} per m²', { value: f.eur(e.ppsqm) })}
          </p>
          <p className="mt-1 text-[7.5pt] text-neutral-600">
            {t('v2.result.rangeMeaning', 'The range shows how prices of the comparable properties are spread. It is not a guarantee that the sale price will fall inside it.')}
          </p>
        </>
      ) : (
        <>
          <p className="mt-1 text-[14pt] font-bold leading-tight text-neutral-900">{none.title}</p>
          <p className="mt-1 text-[9pt] leading-snug text-neutral-800">{none.text}</p>
        </>
      )}
    </div>
  );
};
