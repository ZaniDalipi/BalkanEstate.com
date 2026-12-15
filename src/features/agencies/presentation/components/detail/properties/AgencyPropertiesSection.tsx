import React, { useEffect, useState } from 'react';
import { PropertyCard, PropertyCardSkeleton } from '@/src/features/property-details';
import { SoftIcon } from '@/src/shared/illustrations';
import { countListingTypes, filterByListingType, type ListingTypeFilter, type PropertiesByStatus } from '../../../../domain/agencyStats';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import ListingTypeFilterBar from './ListingTypeFilterBar';
import PropertyStatusTabs, { type PropertyStatusView } from './PropertyStatusTabs';

interface AgencyPropertiesSectionProps {
  byStatus: PropertiesByStatus;
  total: number;
  loading: boolean;
}

/** The agency's listings by status, filtered by sale/rent when it has both. */
const AgencyPropertiesSection: React.FC<AgencyPropertiesSectionProps> = ({ byStatus, total, loading }) => {
  const t = useAgencyT();
  const [view, setView] = useState<PropertyStatusView>('active');
  const [type, setType] = useState<ListingTypeFilter>('all');

  // The page goes back to the top when the tab changes.
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const all = countListingTypes([...byStatus.active, ...byStatus.sold, ...byStatus.rented]);
  const current = byStatus[view];
  const shown = filterByListingType(current, type);

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-6 md:p-8 border border-slate-100">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <SoftIcon name="home" className="w-10 h-10 flex-shrink-0" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t('agencyDetails:properties.portfolio', 'Property Portfolio')}</h2>
            <p className="text-xs text-slate-500">{t('agencyDetails:properties.totalProperties', '{{count}} total properties', { count: total })}</p>
          </div>
        </div>
        <PropertyStatusTabs byStatus={byStatus} view={view} onChange={setView} />
      </div>

      {all.sale > 0 && all.rent > 0 && (
        <ListingTypeFilterBar filter={type} onChange={setType} counts={{ all: current.length, ...countListingTypes(current) }} />
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(i => <PropertyCardSkeleton key={i} />)}
        </div>
      ) : shown.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map(property => <PropertyCard key={property.id || property._id} property={property} />)}
        </div>
      ) : (
        <div className="py-16 text-center">
          <SoftIcon name="home" className="w-16 h-16 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">
            {view === 'active' ? t('agencyDetails:properties.noActiveListings') : t('agencyDetails:properties.noSoldProperties')}
          </p>
          <p className="text-sm text-slate-400 mt-1">
            {view === 'active' ? t('agencyDetails:properties.checkBackSoon') : t('agencyDetails:properties.soldWillAppear')}
          </p>
        </div>
      )}
    </div>
  );
};

export default AgencyPropertiesSection;
