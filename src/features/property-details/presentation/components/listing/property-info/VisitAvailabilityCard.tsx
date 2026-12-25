import React from 'react';
import { useTranslation } from 'react-i18next';
import type { VisitAvailability } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { VISIT_DAY_KEYS } from '../../../../domain/listingFacts';

/** When the seller takes visits: the days (others struck through), the hours, the slot length and a note. */
export const VisitAvailabilityCard: React.FC<{ visits: VisitAvailability }> = ({ visits }) => {
  const { t } = useTranslation(['property', 'agents']);
  return (
    <div className="relative bg-white/70 backdrop-blur-md p-6 sm:p-8 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/60 overflow-hidden">
      <div className="absolute inset-0 bg-blue-50/30 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />

      <div className="relative flex items-center gap-3 mb-5">
        <div className="relative w-10 h-10 rounded-xl bg-white/80 backdrop-blur-sm border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_3px_rgba(0,0,0,0.06)] flex items-center justify-center">
          <SoftIcon name="calendar" className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-neutral-900">{t('details.visitAvailability.title')}</h3>
          <p className="text-xs text-neutral-400">{t('details.visitAvailability.subtitle')}</p>
        </div>
      </div>

      <div className="relative space-y-4">
        <div>
          <span className="text-sm font-semibold text-neutral-700">{t('details.visitAvailability.availableDays')}</span>
          <div className="flex flex-wrap gap-2 mt-2">
            {VISIT_DAY_KEYS.map((key, day) => (
              <span
                key={day}
                className={`px-3 py-1.5 text-xs font-medium rounded-full ${
                  visits.days.includes(day)
                    ? 'bg-blue-100 text-blue-700 border border-blue-200'
                    : 'bg-neutral-100 text-neutral-400 border border-neutral-200 line-through'
                }`}
              >
                {t(`details.visitAvailability.days.${key}`)}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200">
            <SoftIcon name="clock" className="w-5 h-5" />
            <span className="text-sm font-semibold text-blue-700">
              {visits.startTime} - {visits.endTime}
            </span>
          </div>
          <span className="text-xs text-neutral-500">
            {t('details.visitAvailability.slotDuration', { minutes: visits.slotDurationMinutes })}
          </span>
        </div>

        {visits.notes && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2">
              <SoftIcon name="info" className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm text-amber-800">{visits.notes}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
