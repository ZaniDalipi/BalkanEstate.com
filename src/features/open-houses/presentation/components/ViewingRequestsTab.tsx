import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSellerViewings } from '../hooks/useSellerViewings';
import ViewingStatusFilter from './viewings/ViewingStatusFilter';
import ViewingListSkeleton from './viewings/ViewingListSkeleton';
import ViewingsEmpty from './viewings/ViewingsEmpty';
import ViewingCard from './viewings/ViewingCard';

/** My Account → Viewing Requests: the seller's incoming requests, filtered by status, to approve, decline or complete. */
const ViewingRequestsTab: React.FC = () => {
  const { t } = useTranslation(['common', 'property']);
  const v = useSellerViewings();
  const now = new Date();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-800">{t('property:viewings.title', 'Viewing Requests')}</h2>
        <p className="text-neutral-500 text-sm mt-1">
          {t('property:viewings.subtitle', 'Manage property viewing requests from potential buyers. Approve or decline to notify them by email.')}
        </p>
      </div>

      <ViewingStatusFilter value={v.statusFilter} counts={v.counts} onChange={v.setStatusFilter} />

      {v.error && (
        <div role="alert" className="p-4 bg-red-50/60 backdrop-blur-sm border border-red-200/50 rounded-2xl">
          <p className="text-red-700 text-sm">{v.error}</p>
          <button onClick={v.retry} className="text-sm text-red-600 underline mt-1">{t('common:tryAgain', 'Try again')}</button>
        </div>
      )}

      {v.isLoading && <ViewingListSkeleton />}

      {!v.isLoading && v.viewings.length === 0 && <ViewingsEmpty statusFilter={v.statusFilter} />}

      {!v.isLoading && v.viewings.length > 0 && (
        <div className="space-y-4">
          {v.viewings.map(viewing => (
            <ViewingCard
              key={viewing.id}
              viewing={viewing}
              now={now}
              busy={v.answeringId === viewing.id}
              onAnswer={(status, reason) => v.answer(viewing.id, status, reason)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ViewingRequestsTab;
