import React from 'react';
import { useTranslation } from 'react-i18next';
import { isOngoing, type HistoryEntry } from '../../../domain/rentalHistory';
import type { RentalHistoryState } from '../../hooks/history/useRentalHistory';

interface Props { entry: HistoryEntry; h: RentalHistoryState; isOwner: boolean; rentedUntil?: number }

/** One let: dates, length, tenant and notes, income, and delete for past lets (owner). */
const HistoryEntryRow: React.FC<Props> = ({ entry, h, isOwner, rentedUntil }) => {
  const { t } = useTranslation(['rental', 'common']);
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
        entry.isCurrent
          ? 'bg-orange-50 border-orange-200'
          : 'bg-neutral-50 border-neutral-200'
      }`}
    >
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${entry.isCurrent ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'}`} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-neutral-800">
            {h.formatDate(entry.startDate)} — {isOngoing(entry, rentedUntil) ? t('rental:history.ongoing') : h.formatDate(entry.endDate)}
          </span>
          {entry.isCurrent && (
            <span className="text-[10px] font-semibold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded">
              {t('rental:history.current')}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-xs text-neutral-500">
          <span>{h.duration(entry)}</span>
          {entry.tenantName && <span>· {entry.tenantName}</span>}
          {entry.notes && <span className="truncate">· {entry.notes}</span>}
        </div>
      </div>

      <div className="text-right flex-shrink-0">
        <p className="text-sm font-bold text-emerald-700">{h.money(h.income(entry))}</p>
        <p className="text-[10px] text-neutral-400">{h.money(entry.monthlyRent)}/{t('rental:history.mo')}</p>
      </div>

      {isOwner && !entry.isCurrent && (
        <button
          onClick={() => h.deleteEntry(entry._id)}
          className="text-neutral-300 hover:text-red-500 transition-colors flex-shrink-0"
          title={t('common:delete')}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default HistoryEntryRow;
