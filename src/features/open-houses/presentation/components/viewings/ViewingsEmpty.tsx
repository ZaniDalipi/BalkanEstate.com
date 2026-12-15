import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ViewingStatusFilter } from '../../../domain/viewingRequest';

/** No requests at all, or none of the chosen status. */
const ViewingsEmpty: React.FC<{ statusFilter: ViewingStatusFilter }> = ({ statusFilter }) => {
  const { t } = useTranslation(['common', 'property']);
  return (
    <div className="text-center py-16">
      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/40 backdrop-blur-sm border border-white/40 flex items-center justify-center">
        <svg className="w-8 h-8 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-neutral-700 mb-1">{t('property:viewings.empty.title', 'No viewing requests')}</h3>
      <p className="text-neutral-500 text-sm">
        {statusFilter === 'all'
          ? t('property:viewings.empty.description', 'When someone schedules a viewing for your property, it will appear here.')
          : t('property:viewings.empty.filtered', 'No {{status}} viewing requests found.', { status: statusFilter })}
      </p>
    </div>
  );
};

export default ViewingsEmpty;
