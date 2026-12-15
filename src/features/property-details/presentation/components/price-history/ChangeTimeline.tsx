import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PriceHistoryEntry } from '@/src/shared/types';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { fmtDate, fmtEur, pct } from '../../../domain/priceFormat';

/** Every price, newest first, with its change and its €/m². */
interface ChangeTimelineProps {
  entries: PriceHistoryEntry[];
  sqft?: number;
}

const ChangeTimeline: React.FC<ChangeTimelineProps> = ({ entries, sqft }) => {
  const { t, i18n } = useTranslation(['property']);
  const locale = toIntlLocale(i18n.language);
  return (
  <div className="mt-6">
    <h4 className="text-sm font-bold text-neutral-800 mb-3">{t('property:priceHistorySection.changeHistory', 'Price Change History')}</h4>
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-[18px] top-0 bottom-0 w-px bg-neutral-100" />

      <div className="space-y-3">
        {[...entries].reverse().map((e, i) => {
          const delta = e.previousPrice != null ? e.price - e.previousPrice : null;
          const isDown = e.changeType === 'decrease';
          const dotColor = e.changeType === 'increase' ? 'bg-green-500' : isDown ? 'bg-red-500' : 'bg-indigo-500';
          const badgeColor = e.changeType === 'increase'
            ? 'bg-green-50 text-green-700 border-green-200'
            : isDown
            ? 'bg-red-50 text-red-700 border-red-200'
            : 'bg-indigo-50 text-indigo-700 border-indigo-200';

          return (
            <div key={e.id ?? i} className="flex items-start gap-3 pl-2">
              {/* Dot */}
              <div className={`w-4 h-4 rounded-full flex-shrink-0 mt-1 ring-2 ring-white shadow-sm ${dotColor}`} />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-neutral-900">{fmtEur(e.price, locale)}</p>
                  {sqft && sqft > 0 && (
                    <span className="text-xs text-neutral-400">({fmtEur(Math.round(e.price / sqft), locale)}/m²)</span>
                  )}
                  {delta != null && (
                    <span className={`text-[10px] font-bold border rounded-full px-2 py-0.5 ${badgeColor}`}>
                      {delta > 0 ? '▲' : '▼'} {fmtEur(Math.abs(delta), locale)}
                      {e.percentageChange != null && ` (${pct(e.percentageChange)})`}
                    </span>
                  )}
                  {e.changeType === 'initial' && (
                    <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full px-2 py-0.5">
                      {t('property:priceHistorySection.listedBadge', 'Listed')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-400 mt-0.5">{fmtDate(e.changedAt, locale)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────────────

export default ChangeTimeline;
