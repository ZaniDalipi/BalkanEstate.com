import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyListingCounts } from '@/src/shared/types/agency.types';
import { countOf, type ListingStatus } from '../../domain/agencyListings';

interface ListingStatusTabsProps {
  statuses: readonly ListingStatus[];
  chosen: ListingStatus;
  /** Undefined while they are being counted. */
  counts: AgencyListingCounts | undefined;
  onChoose: (status: ListingStatus) => void;
}

const LOOK: Record<ListingStatus, { dot: string; badge: string }> = {
  active: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700' },
  sold: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700' },
  rented: { dot: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700' },
};

/** Active, sold and rented, each with how many there are. */
const ListingStatusTabs: React.FC<ListingStatusTabsProps> = ({ statuses, chosen, counts, onChoose }) => {
  const { t } = useTranslation('agencyDetails');
  const label: Record<ListingStatus, string> = {
    active: t('properties.activeListingsTitle', 'Active Listings'),
    sold: t('properties.soldPropertiesTitle', 'Sold Properties'),
    rented: t('properties.rented', 'Rented'),
  };

  return (
    <div className="flex flex-wrap bg-slate-100 rounded-xl p-1">
      {statuses.map((status) => {
        const isChosen = status === chosen;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChoose(status)}
            className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 sm:gap-2 min-h-11 px-2 sm:px-4 py-2 text-[13px] sm:text-sm font-medium whitespace-nowrap rounded-lg transition-all duration-300 ${
              isChosen ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isChosen ? LOOK[status].dot : 'bg-slate-300'}`} />
            {label[status]}
            <span className={`sm:ml-1 px-1.5 sm:px-2 py-0.5 text-xs font-bold rounded-md ${isChosen ? LOOK[status].badge : 'bg-slate-200 text-slate-500'}`}>
              {counts ? countOf(counts, status) : '…'}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default ListingStatusTabs;
