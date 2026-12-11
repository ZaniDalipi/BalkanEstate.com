import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbData, SuburbEntry } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { useNeighbourhoodFacts } from '../../hooks/useSuburbQueries';
import {
  filterByTier, summarizeNeighbourhoods, tierCounts, type NeighbourhoodTierFilter,
} from '../../utils/neighbourhoodTiers';
import NeighbourhoodSourceBadges from './NeighbourhoodSourceBadges';
import NeighbourhoodViewTabs, { type NeighbourhoodView } from './NeighbourhoodViewTabs';
import NeighbourhoodsBanner from './NeighbourhoodsBanner';
import NeighbourhoodCardGrid from './NeighbourhoodCardGrid';
import { NeighbourhoodCardSkeletonGrid } from './NeighbourhoodCardSkeleton';
import NeighbourhoodMapView from './NeighbourhoodMapView';
import type { CitySuburbMapProps } from '../CitySuburbMap';

interface Props {
  cityName: string;
  city?: string;
  country?: string;
  suburbData: SuburbData | undefined;
  isLoading: boolean;
  hasError: boolean;
  geoData?: CitySuburbMapProps['geoData'];
  geoFetchedAt?: string;
  officialAvgPrice?: number;
  officialSource?: string;
  onViewListings: (suburb: SuburbEntry) => void;
}

/**
 * "Explore Neighbourhoods": every neighbourhood as a card under a banner of
 * headline figures and price-band pills — the way Explore Cities shows the
 * cities of a country — with the map one tab away.
 */
const NeighbourhoodsSection: React.FC<Props> = ({
  cityName, city, country, suburbData, isLoading, hasError, geoData, geoFetchedAt,
  officialAvgPrice, officialSource, onViewListings,
}) => {
  const { t } = useTranslation();
  const k = 'exploreCities:ui.cityDashboard';
  const sectionRef = useRef<HTMLElement>(null);
  const [view, setView] = useState<NeighbourhoodView>('cards');
  const [filter, setFilter] = useState<NeighbourhoodTierFilter>('all');
  const [selected, setSelected] = useState<SuburbEntry | null>(null);
  const { data: facts } = useNeighbourhoodFacts(city, country);

  const suburbs = useMemo(() => suburbData?.suburbs ?? [], [suburbData]);
  const shown = useMemo(() => filterByTier(suburbs, filter), [suburbs, filter]);
  const counts = useMemo(() => tierCounts(suburbs), [suburbs]);
  const summary = useMemo(() => summarizeNeighbourhoods(suburbs), [suburbs]);

  const openOnMap = (suburb: SuburbEntry) => {
    setSelected(suburb);
    setView('map');
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="explore-neighbourhoods-title"
      className="bg-white rounded-xl shadow-md border border-neutral-100 p-5 sm:p-6 mb-8 scroll-mt-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex flex-col gap-1">
          <h3 id="explore-neighbourhoods-title" className="text-lg font-bold text-neutral-900 flex items-center gap-2">
            <SoftIcon name="pin" className="w-6 h-6 flex-shrink-0" />
            {t(`${k}.exploreNeighborhoods`, 'Explore Neighborhoods')}
          </h3>
          {suburbData && <NeighbourhoodSourceBadges suburbData={suburbData} geoFetchedAt={geoFetchedAt} />}
        </div>
        {suburbs.length > 0 && <NeighbourhoodViewTabs active={view} onChange={setView} />}
      </div>

      {isLoading ? (
        <div role="status" aria-label={t('exploreCities:ui.neighbourhoodCards.loading', 'Loading neighbourhoods')}>
          <div className="h-56 sm:h-64 rounded-2xl animate-shimmer mb-6" />
          <NeighbourhoodCardSkeletonGrid count={3} />
        </div>
      ) : hasError ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <SoftIcon name="globe" className="w-12 h-12 mb-3 flex-shrink-0" />
          <p className="text-neutral-500 text-sm">
            {t(`${k}.neighborhoodDataIsBeingPrepared`, 'Neighborhood data is being prepared. Check back soon.')}
          </p>
        </div>
      ) : suburbData && suburbs.length > 0 ? (
        <div id={`neighbourhood-panel-${view}`} role="tabpanel" aria-labelledby={`neighbourhood-tab-${view}`}>
          {view === 'cards' ? (
            <>
              <NeighbourhoodsBanner
                cityName={cityName}
                summary={summary}
                cityAvgPricePerSqm={suburbData.cityAvgPricePerSqm}
                filter={filter}
                counts={counts}
                onFilterChange={setFilter}
              />
              <NeighbourhoodCardGrid
                suburbs={shown}
                filter={filter}
                facts={facts}
                onOpen={openOnMap}
                onViewListings={onViewListings}
                onShowAll={() => setFilter('all')}
              />
            </>
          ) : (
            <NeighbourhoodMapView
              suburbData={suburbData}
              selected={selected}
              onSelect={setSelected}
              onViewListings={onViewListings}
              geoData={geoData}
              officialAvgPrice={officialAvgPrice}
              officialSource={officialSource}
              city={city}
              country={country}
            />
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <SoftIcon name="pin" className="w-12 h-12 mb-3 flex-shrink-0" />
          <p className="text-neutral-500 text-sm">
            {t(`${k}.noNeighborhoodDataAvailableFor`, 'No neighborhood data available for')} {cityName} {t(`${k}.yet`, 'yet.')}
          </p>
        </div>
      )}
    </section>
  );
};

export default NeighbourhoodsSection;
