import React, { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbData, SuburbEntry } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import type { GeoJSONFeatureCollection } from '../../../data/suburbApi';
import { SUBURB_MAP_HEIGHT } from '../suburb-map/suburbMapHeight';
import SuburbDetailPanel from '../suburb-detail/SuburbDetailPanel';

// Leaflet loads with the map only.
const CitySuburbMap = lazy(() => import('../suburb-map/CitySuburbMap'));

interface Props {
  data: SuburbData;
  shapes?: GeoJSONFeatureCollection;
  officialAvgPrice: number | null;
  selected: SuburbEntry | null;
  onSelect: (suburb: SuburbEntry | null) => void;
  onViewListings: (suburb: SuburbEntry) => void;
  city?: string;
  country?: string;
}

/** The neighbourhood map with the selected neighbourhood's details beside it. */
const SuburbMapView: React.FC<Props> = ({ data, shapes, officialAvgPrice, selected, onSelect, onViewListings, city, country }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Map — bleeds into the card padding on phones for more width */}
      <div className="flex-1 min-w-0 -mx-3 sm:mx-0">
        <Suspense fallback={<div className={`${SUBURB_MAP_HEIGHT} bg-neutral-100 rounded-xl animate-pulse`} />}>
          <CitySuburbMap
            suburbs={data.suburbs}
            cityAvgPricePerSqm={data.cityAvgPricePerSqm}
            selectedSuburb={selected}
            onSuburbSelect={onSelect}
            geoData={shapes}
            officialAvgPrice={officialAvgPrice ?? undefined}
            officialSource={officialAvgPrice !== null ? 'BIS' : undefined}
          />
        </Suspense>
      </div>

      {!selected && (
        <p className="lg:hidden text-xs text-neutral-400 text-center -mt-1 mb-1 flex items-center justify-center gap-1">
          <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
          {t('exploreCities:ui.cityDashboard.tapANeighbourhoodOnThe', 'Tap a neighbourhood on the map for details')}
        </p>
      )}

      <div className="w-full lg:w-72 flex-shrink-0">
        {selected ? (
          <SuburbDetailPanel
            suburb={selected}
            cityAvgPricePerSqm={data.cityAvgPricePerSqm}
            onClose={() => onSelect(null)}
            onViewListings={onViewListings}
            city={city}
            country={country}
          />
        ) : (
          <div className="hidden lg:flex h-full flex-col items-center justify-center py-10 text-center border-2 border-dashed border-neutral-200 rounded-xl">
            <SoftIcon name="pin" className="w-12 h-12 mb-2 flex-shrink-0" />
            <p className="text-sm font-medium text-neutral-500">{t('exploreCities:ui.cityDashboard.clickANeighborhood', 'Click a neighborhood')}</p>
            <p className="text-xs text-neutral-400 mt-1">{t('exploreCities:ui.cityDashboard.toSeeDetailedStats', 'to see detailed stats')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SuburbMapView;
