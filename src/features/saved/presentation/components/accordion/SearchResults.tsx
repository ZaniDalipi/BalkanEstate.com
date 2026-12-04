import React from 'react';
import { useTranslation } from 'react-i18next';
import type L from 'leaflet';
import type { Property } from '@/types';
import { PropertyCard, PropertyCardSkeleton } from '@/src/features/property-details';
import { MapComponent } from '@/src/features/map';

interface Props {
  matching: Property[];
  mapBounds: L.LatLngBounds | null;
  flyTarget: { center: [number, number]; zoom: number } | null;
  onFlyComplete: () => void;
  isLoading: boolean;
}

const noop = () => {};
const GRID = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4';

/** The open accordion: the saved area on a map (when there is one) and the homes found. */
const SearchResults: React.FC<Props> = ({ matching, mapBounds, flyTarget, onFlyComplete, isLoading }) => {
  const { t } = useTranslation(['saved']);
  return (
    <div className="p-4 bg-neutral-50/70 border-t border-neutral-200 animate-fade-in">
      {mapBounds && (
        <div className="mb-4 rounded-lg overflow-hidden border border-neutral-300 shadow-sm" style={{ height: '400px' }}>
          <MapComponent
            properties={matching}
            onMapMove={noop}
            userLocation={null}
            onSaveSearch={noop}
            isSaving={false}
            isAuthenticated={false}
            mapBounds={null}
            drawnBounds={mapBounds}
            onDrawComplete={noop}
            isDrawing={false}
            onDrawStart={noop}
            flyToTarget={flyTarget}
            onFlyComplete={onFlyComplete}
            onRecenter={noop}
            isMobile={false}
            searchMode="manual"
            hideControls={true}
          />
        </div>
      )}

      {isLoading ? (
        <div className={GRID}>
          {Array.from({ length: 4 }).map((_, index) => <PropertyCardSkeleton key={index} />)}
        </div>
      ) : matching.length > 0 ? (
        <div className={GRID}>
          {matching.map((prop) => <PropertyCard key={prop.id} property={prop} />)}
        </div>
      ) : (
        <p className="text-center text-neutral-500 py-4">{t('accordion.noProperties')}</p>
      )}
    </div>
  );
};

export default SearchResults;
