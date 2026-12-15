import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationStatus } from '../../../domain/valuationV2Types';

const TEXT: Record<ValuationStatus, string> = {
  TRANSACTION_BASED_ESTIMATE: 'Based on verified sales',
  ASKING_PRICE_ESTIMATE: 'Based on asking prices',
  LIMITED_MARKET_EVIDENCE: 'Limited market evidence',
  INSUFFICIENT_DATA: 'Not enough data',
  UNSUPPORTED_PROPERTY_TYPE: 'Not available for this type',
};
const TONE: Record<ValuationStatus, string> = {
  TRANSACTION_BASED_ESTIMATE: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  ASKING_PRICE_ESTIMATE: 'bg-sky-50 text-sky-800 ring-sky-200',
  LIMITED_MARKET_EVIDENCE: 'bg-amber-50 text-amber-800 ring-amber-200',
  INSUFFICIENT_DATA: 'bg-slate-100 text-slate-700 ring-slate-200',
  UNSUPPORTED_PROPERTY_TYPE: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export const StatusBadge: React.FC<{ status: ValuationStatus }> = ({ status }) => {
  const { t } = useTranslation('valuation');
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${TONE[status]}`}>
      {t(`v2.status.${status}`, TEXT[status])}
    </span>
  );
};
