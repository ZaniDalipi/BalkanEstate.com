import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbData, SuburbEntry } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import type { CityGeoDataResponse } from '../../../data/suburbApi';
import { SUBURB_MAP_HEIGHT } from '../suburb-map/suburbMapHeight';
import SuburbSourceInfo from './SuburbSourceInfo';
import SuburbListGrid from './SuburbListGrid';
import SuburbMapView from './SuburbMapView';

type SuburbView = 'map' | 'list';

interface Props {
  cityName: string;
  data?: SuburbData;
  isLoading: boolean;
  isError: boolean;
  geoData?: CityGeoDataResponse;
  officialAvgPrice: number | null;
  onViewListings: (suburb: SuburbEntry) => void;
  city?: string;
  country?: string;
}

/** The city's neighbourhoods on a map or as a list, with one selected at a time. */
const NeighbourhoodExplorer: React.FC<Props> = ({
  cityName, data, isLoading, isError, geoData, officialAvgPrice, onViewListings, city, country,
}) => {
  const { t } = useTranslation(['exploreCities']);
  const [view, setView] = useState<SuburbView>('map');
  const [selected, setSelected] = useState<SuburbEntry | null>(null);
  const hasSuburbs = !!data && data.suburbs.length > 0;

  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
            <SoftIcon name="pin" className="w-6 h-6 flex-shrink-0" />
            {t('exploreCities:ui.cityDashboard.exploreNeighborhoods', 'Explore Neighborhoods')}
          </h3>
          {data && <SuburbSourceInfo data={data} shapesFetchedAt={geoData?.fetchedAt} />}
        </div>
        <div className="flex gap-1 bg-neutral-100 rounded-xl p-1 w-fit">
          {(['map', 'list'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                view === v ? 'bg-white text-primary shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
              }`}
            >
              {v === 'map' ? t('exploreCities:ui.cityDashboard.interactiveMap', 'Interactive Map') : t('exploreCities:ui.cityDashboard.listView', 'List View')}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className=" space-y-3">
          <div className={`${SUBURB_MAP_HEIGHT} -mx-3 sm:mx-0 bg-neutral-100 rounded-xl`} />
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-neutral-100 rounded-lg" />)}
          </div>
        </div>
      )}

      {!isLoading && isError && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <SoftIcon name="globe" className="w-12 h-12 mb-3 flex-shrink-0" />
          <p className="text-neutral-500 text-sm">
            {t('exploreCities:ui.cityDashboard.neighborhoodDataIsBeingPrepared', 'Neighborhood data is being prepared. Check back soon.')}
          </p>
        </div>
      )}

      {!isLoading && !isError && hasSuburbs && (view === 'map' ? (
        <SuburbMapView
          data={data}
          shapes={geoData?.boundaries}
          officialAvgPrice={officialAvgPrice}
          selected={selected}
          onSelect={setSelected}
          onViewListings={onViewListings}
          city={city}
          country={country}
        />
      ) : (
        <SuburbListGrid
          suburbs={data.suburbs}
          selected={selected}
          onPick={(suburb) => {
            setSelected(selected?.name === suburb.name ? null : suburb);
            setView('map');
          }}
        />
      ))}

      {!isLoading && !isError && !hasSuburbs && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <SoftIcon name="pin" className="w-12 h-12 mb-3 flex-shrink-0" />
          <p className="text-neutral-500 text-sm">{t('exploreCities:ui.cityDashboard.noNeighborhoodDataAvailableFor', 'No neighborhood data available for')} {cityName} {t('exploreCities:ui.cityDashboard.yet', 'yet.')}</p>
        </div>
      )}
    </div>
  );
};

export default NeighbourhoodExplorer;
