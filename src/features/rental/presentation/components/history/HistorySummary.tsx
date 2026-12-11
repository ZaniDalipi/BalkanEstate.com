import React from 'react';
import { useTranslation } from 'react-i18next';
import { averageMonthlyRent } from '../../../domain/rentalHistory';
import type { RentalHistoryState } from '../../hooks/history/useRentalHistory';

/** Total income, number of periods and the average rent. */
const HistorySummary: React.FC<{ h: RentalHistoryState }> = ({ h }) => {
  const { t } = useTranslation(['rental']);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
      <div className="bg-emerald-50 rounded-lg p-3 text-center">
        <p className="text-[10px] uppercase tracking-wide text-emerald-600 font-medium">{t('rental:history.totalIncome')}</p>
        <p className="text-lg font-bold text-emerald-700">{h.money(h.totalIncome)}</p>
      </div>
      <div className="bg-blue-50 rounded-lg p-3 text-center">
        <p className="text-[10px] uppercase tracking-wide text-blue-600 font-medium">{t('rental:history.totalPeriods')}</p>
        <p className="text-lg font-bold text-blue-700">{h.entries.length}</p>
      </div>
      <div className="bg-purple-50 rounded-lg p-3 text-center hidden sm:block">
        <p className="text-[10px] uppercase tracking-wide text-purple-600 font-medium">{t('rental:history.avgMonthlyRent')}</p>
        <p className="text-lg font-bold text-purple-700">{h.money(averageMonthlyRent(h.entries))}</p>
      </div>
    </div>
  );
};

export default HistorySummary;
