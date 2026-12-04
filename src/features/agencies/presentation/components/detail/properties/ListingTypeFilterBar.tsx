import React from 'react';
import { ListingTypePicture } from '@/src/shared/illustrations';
import type { ListingTypeFilter } from '../../../../domain/agencyStats';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

interface ListingTypeFilterBarProps {
  filter: ListingTypeFilter;
  onChange: (filter: ListingTypeFilter) => void;
  counts: { all: number; sale: number; rent: number };
}

const CHIP = 'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors';

/** All / for sale / for rent, for an agency that has both kinds. */
const ListingTypeFilterBar: React.FC<ListingTypeFilterBarProps> = ({ filter, onChange, counts }) => {
  const t = useAgencyT();
  return (
    <div className="flex gap-2 mb-6">
      <button onClick={() => onChange('all')} className={`${CHIP} ${filter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
        {t('agencyDetails:properties.allCount', 'All ({{count}})', { count: counts.all })}
      </button>
      <button onClick={() => onChange('sale')} className={`${CHIP} ${filter === 'sale' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
        <ListingTypePicture type="sale" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
        {t('agencyDetails:properties.forSaleCount', 'For Sale ({{count}})', { count: counts.sale })}
      </button>
      <button onClick={() => onChange('rent')} className={`${CHIP} ${filter === 'rent' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}>
        <ListingTypePicture type="rent" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
        {t('agencyDetails:properties.forRentCount', 'For Rent ({{count}})', { count: counts.rent })}
      </button>
    </div>
  );
};

export default ListingTypeFilterBar;
