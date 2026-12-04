import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { GoogleMap } from '@react-google-maps/api';
import { useGoogleMapLoader, GOOGLE_MAPS_MAP_ID } from '@/src/features/map';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { listingCoords, type GeocodedListing } from '../../domain/mapCoords';
import { useGeocodedListings } from '../hooks/useGeocodedListings';
import MapPhotoMarker from './map/MapPhotoMarker';
import MapListingPopup from './map/MapListingPopup';
import MapStatusPanel from './map/MapStatusPanel';

interface BusinessDirectoryMapProps {
  listings: BusinessListing[];
  onListingClick: (listing: BusinessListing) => void;
}

// Balkan region center
const BALKAN_CENTER = { lat: 42.5, lng: 21.0 };
const DEFAULT_ZOOM = 7;

const mapContainerStyle: React.CSSProperties = { width: '100%', height: '100%' };

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: true,
  gestureHandling: 'greedy',
  ...(GOOGLE_MAPS_MAP_ID ? { mapId: GOOGLE_MAPS_MAP_ID } : {}),
  styles: [
    { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
  ],
};

/** The directory's map view: a photo marker per listing that can be placed, and a card for the selected one. */
const BusinessDirectoryMap: React.FC<BusinessDirectoryMapProps> = ({ listings, onListingClick }) => {
  const { t } = useTranslation('businessDirectory');
  const { isLoaded, loadError } = useGoogleMapLoader();
  const mapRef = useRef<google.maps.Map | null>(null);
  const [selected, setSelected] = useState<GeocodedListing | null>(null);
  const { mappable, isGeocoding } = useGeocodedListings(listings, isLoaded);

  const onMapLoad = useCallback((map: google.maps.Map) => { mapRef.current = map; }, []);

  // Fit the map to the listings whenever they change, never closer than street level.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mappable.length === 0) return;
    const bounds = new google.maps.LatLngBounds();
    mappable.forEach(l => {
      const coords = listingCoords(l);
      if (coords) bounds.extend(coords);
    });
    map.fitBounds(bounds, { top: 50, right: 50, bottom: 50, left: 50 });
    const listener = google.maps.event.addListener(map, 'idle', () => {
      if (map.getZoom()! > 15) map.setZoom(15);
      google.maps.event.removeListener(listener);
    });
  }, [mappable]);

  const handleSelect = useCallback((listing: GeocodedListing) => {
    setSelected(listing);
    const coords = listingCoords(listing);
    if (mapRef.current && coords) mapRef.current.panTo(coords);
  }, []);

  if (loadError) return <MapStatusPanel status="error" />;
  if (!isLoaded || isGeocoding) return <MapStatusPanel status={!isLoaded ? 'loading' : 'geocoding'} />;
  if (mappable.length === 0) return <MapStatusPanel status="empty" />;

  const selectedCoords = selected ? listingCoords(selected) : null;

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden shadow-lg border border-neutral-200">
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={BALKAN_CENTER}
        zoom={DEFAULT_ZOOM}
        onLoad={onMapLoad}
        options={mapOptions}
        onClick={() => setSelected(null)}
      >
        {mappable.map(listing => {
          const coords = listingCoords(listing);
          if (!coords) return null;
          return <MapPhotoMarker key={listing.id} listing={listing} position={coords} selected={selected?.id === listing.id} onSelect={handleSelect} />;
        })}
        {selected && selectedCoords && (
          <MapListingPopup listing={selected} position={selectedCoords} onClose={() => setSelected(null)} onOpen={onListingClick} />
        )}
      </GoogleMap>

      {/* Listing count badge */}
      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-md border border-neutral-200 text-xs font-medium text-neutral-700 flex items-center gap-1.5">
        <SoftIcon name="pin" className="w-4 h-4" />
        {t('map.listingCount', { count: mappable.length, defaultValue: '{{count}} on map' })}
      </div>
    </div>
  );
};

export default BusinessDirectoryMap;
