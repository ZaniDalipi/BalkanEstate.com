import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PropertyValuation } from '../../../domain/valuation';
import { reportReference } from '../../../domain/valuationReport';

interface ReportHeaderProps {
  valuation: PropertyValuation;
}

/** The report band: city, date, reference and the "saved" badge. */
const ReportHeader: React.FC<ReportHeaderProps> = ({ valuation }) => {
  const { t, i18n } = useTranslation(['valuation']);
  const reference = reportReference(valuation._id);
  const valuedOn = valuation.createdAt ? new Date(valuation.createdAt) : new Date();
  const valuedOnLabel = new Intl.DateTimeFormat(i18n.language || undefined, {
    day: 'numeric', month: 'short', year: 'numeric',
  }).format(Number.isNaN(valuedOn.getTime()) ? new Date() : valuedOn);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-neutral-200 px-4 py-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <SoftIcon name="docCheck" className="w-9 h-9 flex-shrink-0" />
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-neutral-800 leading-tight truncate">
            {t('valuation:result.reportTitle', 'Valuation Report')}
          </h3>
          <p className="text-[11px] text-neutral-500 truncate">
            {valuation.city}, {valuation.country} · {valuedOnLabel} · #{reference}
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-green-600 bg-green-50 border border-green-100 rounded-full px-2.5 py-1 flex-shrink-0">
        <SoftIcon name="check" className="w-4 h-4" />
        {t('valuation:result.savedBadge', 'Saved to your history')}
      </span>
    </div>
  );
};

export default ReportHeader;
