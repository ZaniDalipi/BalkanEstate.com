import React, { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbData, SuburbEntry } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import SuburbDetailPanel from '../SuburbDetailPanel';
import { SUBURB_MAP_HEIGHT } from '../suburbMapSize';
import type { CitySuburbMapProps } from '../CitySuburbMap';

// Leaflet only loads when the map is shown.
const CitySuburbMap = lazy(() => import('../CitySuburbMap'));

interface Props {
  suburbData: SuburbData;
  selected: SuburbEntry | null;
  onSelect: (suburb: SuburbEntry | null) => void;
  onViewListings: (suburb: SuburbEntry) => void;
  geoData?: CitySuburbMapProps['geoData'];
  officialAvgPrice?: number;
  officialSource?: string;
  city?: string;
  country?: string;
}

/** The neighbourhood map with the chosen neighbourhood's details beside it. */
const NeighbourhoodMapView: React.FC<Props> = ({
  suburbData, selected, onSelect, onViewListings, geoData, officialAvgPrice, officialSource, city, country,
}) => {
  const { t } = useTranslation();
  const k = 'exploreCities:ui.cityDashboard';
  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Phones: the map runs to the card's edges (-mx-5 = the card's p-5). */}
      <div className="flex-1 min-w-0 -mx-5 sm:mx-0">
        <Suspense fallback={<div className={`${SUBURB_MAP_HEIGHT} rounded-xl animate-shimmer`} />}>
          <CitySuburbMap
            suburbs={suburbData.suburbs}
            cityAvgPricePerSqm={suburbData.cityAvgPricePerSqm}
            selectedSuburb={selected}
            onSuburbSelect={onSelect}
            geoData={geoData}
            officialAvgPrice={officialAvgPrice}
            officialSource={officialSource}
          />
        </Suspense>
      </div>

      {!selected && (
        <p className="lg:hidden text-xs text-neutral-400 text-center -mt-1 mb-1 flex items-center justify-center gap-1">
          <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
          {t(`${k}.tapANeighbourhoodOnThe`, 'Tap a neighbourhood on the map for details')}
        </p>
      )}

      <div className="w-full lg:w-72 flex-shrink-0">
        {selected ? (
          <SuburbDetailPanel
            suburb={selected}
            cityAvgPricePerSqm={suburbData.cityAvgPricePerSqm}
            onClose={() => onSelect(null)}
            onViewListings={onViewListings}
            city={city}
            country={country}
          />
        ) : (
          <div className="hidden lg:flex h-full flex-col items-center justify-center py-10 text-center border-2 border-dashed border-neutral-200 rounded-xl">
            <SoftIcon name="pin" className="w-12 h-12 mb-2 flex-shrink-0" />
            <p className="text-sm font-medium text-neutral-500">{t(`${k}.clickANeighborhood`, 'Click a neighborhood')}</p>
            <p className="text-xs text-neutral-400 mt-1">{t(`${k}.toSeeDetailedStats`, 'to see detailed stats')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NeighbourhoodMapView;
