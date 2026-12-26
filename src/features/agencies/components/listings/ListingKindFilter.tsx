import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyListingCounts } from '@/src/shared/types/agency.types';
import { ListingTypePicture } from '@/src/shared/illustrations';
import { countOf, LISTING_KINDS, type ListingChoice, type ListingKind } from '../../domain/agencyListings';

interface ListingKindFilterProps {
  choice: ListingChoice;
  counts: AgencyListingCounts | undefined;
  onChoose: (kind: ListingKind) => void;
}

const LOOK: Record<ListingKind, { on: string; off: string }> = {
  all: { on: 'bg-slate-800 text-white', off: 'bg-slate-100 text-slate-600 hover:bg-slate-200' },
  sale: { on: 'bg-emerald-600 text-white', off: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
  rent: { on: 'bg-blue-600 text-white', off: 'bg-blue-50 text-blue-700 hover:bg-blue-100' },
};

/** Everything, for sale or for rent, within the chosen status. */
const ListingKindFilter: React.FC<ListingKindFilterProps> = ({ choice, counts, onChoose }) => {
  const { t } = useTranslation('agencyDetails');
  const label = (kind: ListingKind): string => {
    const count = counts ? countOf(counts, choice.status, kind) : '…';
    if (kind === 'all') return t('properties.allCount', { count: count as number, defaultValue: 'All ({{count}})' });
    if (kind === 'sale') return t('properties.forSaleCount', { count: count as number, defaultValue: 'For Sale ({{count}})' });
    return t('properties.forRentCount', { count: count as number, defaultValue: 'For Rent ({{count}})' });
  };

  return (
    <div className="flex flex-wrap gap-2">
      {LISTING_KINDS.map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={choice.kind === kind}
          onClick={() => onChoose(kind)}
          className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${choice.kind === kind ? LOOK[kind].on : LOOK[kind].off}`}
        >
          {kind !== 'all' && <ListingTypePicture type={kind} className="inline-block w-4 h-4 mr-1 align-[-3px]" />}
          {label(kind)}
        </button>
      ))}
    </div>
  );
};

export default ListingKindFilter;
