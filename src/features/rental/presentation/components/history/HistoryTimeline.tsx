import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { RentalHistoryState } from '../../hooks/history/useRentalHistory';
import HistoryEntryRow from './HistoryEntryRow';

interface Props { h: RentalHistoryState; isOwner: boolean; rentedUntil?: number }

/** The lets grouped by year with each year's income, or the empty state. */
const HistoryTimeline: React.FC<Props> = ({ h, isOwner, rentedUntil }) => {
  const { t } = useTranslation(['rental']);
  if (h.entries.length === 0) {
    return (
      <div className="text-center py-8">
        <SoftIcon name="clipboard" className="w-12 h-12 mx-auto mb-2 opacity-80" />
        <p className="text-sm text-neutral-400">{t('rental:history.noHistory')}</p>
        {isOwner && (
          <p className="text-xs text-neutral-400 mt-1">{t('rental:history.noHistoryHint')}</p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {h.years.map(year => (
        <div key={year}>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-bold text-neutral-700">{year}</h4>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {h.money(h.yearIncome(year))}
            </span>
          </div>
          <div className="space-y-2">
            {h.byYear[year].map(entry => (
              <HistoryEntryRow key={entry._id} entry={entry} h={h} isOwner={isOwner} rentedUntil={rentedUntil} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default HistoryTimeline;
