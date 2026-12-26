import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import type { Map as LeafletMap } from 'leaflet';
import ServerClusterMarkers from '@/src/features/map/components/ServerClusterMarkers';
import type { AgencyListingArea } from '@/src/shared/types/agency.types';
import { useAgencyMap, type MapViewport } from '../../../hooks/useAgencyMap';
import ListingPin from './ListingPin';

const viewOf = (map: LeafletMap): MapViewport => ({ boundsJSON: JSON.stringify(map.getBounds()), zoom: Math.round(map.getZoom()) });

/** Tells what part of the map is in view, once it has a size and after every move. */
const ViewReporter: React.FC<{ onView: (view: MapViewport) => void }> = ({ onView }) => {
  const map = useMapEvents({ moveend: () => onView(viewOf(map)), resize: () => onView(viewOf(map)) });
  useEffect(() => {
    map.invalidateSize();
    onView(viewOf(map));
  }, [map, onView]);
  return null;
};

/** The map itself: counts from afar, pins from close by, only for the part in view. */
const AgencyMapCanvas: React.FC<{ agencyId: string; area: AgencyListingArea }> = ({ agencyId, area }) => {
  const { t } = useTranslation('common');
  const [view, setView] = useState<MapViewport>({ boundsJSON: null, zoom: 7 });
  const { data, isFetching, isError, refetch } = useAgencyMap(agencyId, view);

  return (
    <div className="relative h-full">
      <MapContainer
        bounds={[[area.south, area.west], [area.north, area.east]]}
        boundsOptions={{ padding: [40, 40], maxZoom: 14 }}
        scrollWheelZoom
        className="w-full h-full"
        maxZoom={22}
        minZoom={3}
      >
        <TileLayer attribution="&copy; Google Maps" url="https://mt1.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}" maxZoom={22} />
        <ViewReporter onView={setView} />
        <ServerClusterMarkers clusters={data?.clusters} />
        {data?.pins.map((property) => <ListingPin key={property.id} property={property} />)}
      </MapContainer>
      {isFetching && (
        <div aria-hidden="true" className="absolute inset-x-0 top-0 z-[1000] h-1 animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-primary/20 via-primary to-primary/20 bg-[length:200%_100%]" />
      )}
      {isError && !isFetching && (
        <div role="alert" className="absolute inset-x-4 bottom-4 z-[1000] flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-2 text-sm text-slate-700 shadow-lg">
          {t('errors.genericError', 'An error occurred. Please try again later.')}
          <button type="button" onClick={() => void refetch()} className="min-h-11 px-3 font-semibold text-primary">{t('retry', 'Retry')}</button>
        </div>
      )}
    </div>
  );
};

export default AgencyMapCanvas;
