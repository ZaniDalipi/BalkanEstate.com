import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PriceInterval } from '@/src/shared/types';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { SoftIcon } from '@/src/shared/illustrations';
import { fmtEur } from '../../../domain/priceFormat';

/** A rental's pricing schedule by period, marking the one running now. */
interface PriceIntervalsProps {
  intervals: PriceInterval[];
  currentPrice: number;
}

const PriceIntervalsSection: React.FC<PriceIntervalsProps> = ({ intervals, currentPrice }) => {
  const { t, i18n } = useTranslation(['property']);
  const locale = toIntlLocale(i18n.language);
  if (intervals.length === 0) return null;

  const now = Date.now();
  const sorted = [...intervals].sort((a, b) => a.startDate - b.startDate);

  return (
    <div className="mt-8">
      <h4 className="text-sm font-bold text-neutral-800 mb-3 flex items-center gap-2">
        <SoftIcon name="calendar" className="w-5 h-5 flex-shrink-0" />
        {t('property:priceHistorySection.pricingSchedule', 'Pricing Schedule')}
      </h4>

      <div className="space-y-2">
        {sorted.map((iv, i) => {
          const isActive = iv.startDate <= now && (!iv.endDate || iv.endDate >= now);
          return (
            <div
              key={i}
              className={`flex items-center justify-between rounded-xl px-4 py-3 border ${
                isActive
                  ? 'bg-primary/5 border-primary/20'
                  : 'bg-neutral-50 border-neutral-100'
              }`}
            >
              <div className="min-w-0">
                {iv.label && <p className="text-xs font-semibold text-neutral-700 truncate">{iv.label}</p>}
                <p className="text-[11px] text-neutral-500">
                  {new Date(iv.startDate).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })}
                  {' – '}
                  {iv.endDate
                    ? new Date(iv.endDate).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })
                    : t('property:priceHistorySection.ongoing', 'Ongoing')}
                </p>
              </div>
              <div className="text-right flex-shrink-0 ml-4">
                <p className={`text-base font-black ${isActive ? 'text-primary' : 'text-neutral-700'}`}>
                  {fmtEur(iv.price, locale)}<span className="text-xs font-normal text-neutral-500">{t('property:priceHistorySection.perMonth', '/mo')}</span>
                </p>
                {isActive && (
                  <span className="text-[10px] font-bold text-primary bg-primary/10 rounded-full px-2 py-0.5">{t('property:priceHistorySection.current', 'Current')}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── Change Timeline List ───────────────────────────────────────────────────────

export default PriceIntervalsSection;
