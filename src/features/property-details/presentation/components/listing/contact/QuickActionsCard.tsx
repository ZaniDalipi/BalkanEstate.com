import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { ShareButton } from './ShareButton';

interface Props { property: Property; onEmail: () => void; onScheduleVisit: () => void }

/** Call, email and share, then "Schedule a visit" (open only when the seller takes visits; gone once sold). */
export const QuickActionsCard: React.FC<Props> = ({ property, onEmail, onScheduleVisit }) => {
  const { t } = useTranslation(['property', 'rental', 'common']);
  return (
    <div data-section="availability" className="scroll-mt-24 bg-white p-4 rounded-xl shadow-lg border border-neutral-200">
      <h3 className="text-sm font-semibold text-neutral-600 mb-3 uppercase tracking-wide">{t('property:actions.quickActions')}</h3>
      <div className="grid grid-cols-3 gap-2">
        {/* Call Button */}
        {property.seller?.phone ? (
          <a
            href={`tel:${property.seller.phone}`}
            className="flex flex-col items-center justify-center p-3 rounded-xl border-2 bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-green-50 hover:border-green-200 hover:text-green-600 transition-all duration-200"
          >
            <SoftIcon name="phone" className="w-8 h-8 mb-1" />
            <span className="text-xs font-medium">{t('property:actions.call', 'Call')}</span>
          </a>
        ) : (
          <button
            disabled
            className="flex flex-col items-center justify-center p-3 rounded-xl border-2 bg-neutral-50 border-neutral-100 text-neutral-300 cursor-not-allowed"
          >
            <SoftIcon name="phone" className="w-8 h-8 mb-1 opacity-40 grayscale" />
            <span className="text-xs font-medium">{t('property:actions.call', 'Call')}</span>
          </button>
        )}

        {/* Email / Message Button */}
        <button
          onClick={onEmail}
          className="flex flex-col items-center justify-center p-3 rounded-xl border-2 bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all duration-200"
        >
          <SoftIcon name="envelope" className="w-8 h-8 mb-1" />
          <span className="text-xs font-medium">{t('property:actions.email', 'Email')}</span>
        </button>

        {/* Share Button */}
        <ShareButton title={property.title} />
      </div>

      {/* Schedule Visit Button */}
      {property.status !== 'sold' && (
        <button
          onClick={property.visitAvailability?.enabled ? onScheduleVisit : undefined}
          disabled={!property.visitAvailability?.enabled}
          className={`w-full mt-3 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all duration-200 ${property.visitAvailability?.enabled ? 'bg-primary hover:bg-primary-dark text-white shadow-md hover:shadow-lg' : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'}`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {t('property:actions.scheduleVisit')}
        </button>
      )}
    </div>
  );
};
