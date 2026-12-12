/**
 * Drop a pin on a map: tap the map or drag the pin, search for a place, or
 * use your location. Reports the coordinates (and, when asked, the address and
 * the settled zoom). The map pieces live in ../map and ../hooks/mapPicker.
 */
import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { findCityCentre } from '@/shared/geo';
import { latLngLabel, PICKED_PLACE_FLIGHT, PICKED_PLACE_ZOOM } from '../../domain/mapPicker';
import { useLocationSearch, type LocationSuggestion } from '../hooks/useLocationSearch';
import { useLatestRef } from '../hooks/mapPicker/useLatestRef';
import { usePickerMap } from '../hooks/mapPicker/usePickerMap';
import { usePinFollow } from '../hooks/mapPicker/usePinFollow';
import { useGeolocatePin } from '../hooks/mapPicker/useGeolocatePin';
import { useMapLayer } from '../hooks/mapPicker/useMapLayer';
import LocationSearchBox from './mapPicker/LocationSearchBox';
import LocateMeButton from './mapPicker/LocateMeButton';
import MapTypeToggle from './mapPicker/MapTypeToggle';
import PinDetails from './mapPicker/PinDetails';

interface MapLocationPickerProps {
  lat: number;
  lng: number;
  address: string;
  zoom?: number;
  country?: string;
  city?: string;
  cityLat?: number;
  cityLng?: number;
  onLocationChange: (lat: number, lng: number) => void;
  onAddressChange?: (address: string) => void;
  /**
   * Reports the map's zoom whenever the user settles on a new one. Set by
   * callers that store a zoom level alongside the pin (the villa-destination
   * admin), so "how close the map was" is captured from the map itself rather
   * than typed in as a number.
   */
  onZoomChange?: (zoom: number) => void;
  /** Overrides the heading for callers that are not pinning a property. */
  title?: string;
  autoDetectLocation?: boolean;
}

const MapLocationPicker: React.FC<MapLocationPickerProps> = ({ lat, lng, address, zoom = 15, country, city, cityLat, cityLng, onLocationChange, onAddressChange, onZoomChange, title, autoDetectLocation }) => {
  const { t } = useTranslation(['search']);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [showResults, setShowResults] = useState(false);

  // Callers that know the city centre pass it in; the rest (e.g. the business
  // directory forms) only know the names, so fall back to the canonical list.
  const cityCentre = useMemo(() => {
    if (Number.isFinite(cityLat) && Number.isFinite(cityLng)) {
      return { lat: cityLat as number, lng: cityLng as number };
    }
    const known = findCityCentre(country, city);
    return known ? { lat: known.lat, lng: known.lng } : null;
  }, [cityLat, cityLng, country, city]);

  const search = useLocationSearch({ country, city, cityCentre });

  // The map is built once and its click/drag handlers are bound with it, so a
  // callback captured there would stay the one from the first render forever —
  // a pin moved later would write into a stale copy of the form and the
  // latitude/longitude fields would never catch up. Refs keep every handler
  // calling the callbacks this render was given.
  const onLocationChangeRef = useLatestRef(onLocationChange);
  const onAddressChangeRef = useLatestRef(onAddressChange);
  const onZoomChangeRef = useLatestRef(onZoomChange);
  const callbacks = useMemo(() => ({
    onLocationChange: onLocationChangeRef,
    onAddressChange: onAddressChangeRef,
    onZoomChange: onZoomChangeRef,
  }), [onLocationChangeRef, onAddressChangeRef, onZoomChangeRef]);

  const { mapRef, markerRef, streetLayerRef, satelliteLayerRef, isDragging } = usePickerMap({
    containerRef: mapContainerRef, lat, lng, zoom, address, callbacks, t,
  });
  usePinFollow({ mapRef, markerRef, lat, lng, zoom, address, isDragging, t });
  const { mapType, showLayer } = useMapLayer(mapRef, streetLayerRef, satelliteLayerRef);
  const { isGettingLocation, locationError, setLocationError, locateNow } = useGeolocatePin({
    mapRef, callbacks, setSearchQuery: search.setQuery, autoDetect: autoDetectLocation, t,
  });

  /**
   * Move the pin to a chosen suggestion.
   *
   * Google predictions carry no coordinates, so they are resolved to a real
   * position before the marker and the map are moved.
   */
  const handleResultSelect = async (suggestion: LocationSuggestion) => {
    const resolved = await search.resolveSuggestion(suggestion);
    if (!resolved) {
      setLocationError(t('search:map.locationLookupFailed', 'Could not look up that place. Please try another result or drop the pin on the map.'));
      return;
    }

    const { lat: newLat, lng: newLng, address: locationName } = resolved;
    setLocationError(null);

    // Move marker and map directly rather than waiting on the prop round trip.
    if (markerRef.current) {
      markerRef.current.setLatLng([newLat, newLng]);
      markerRef.current.setPopupContent(`<b>${t('search:map.locationSet')}</b><br>${latLngLabel(newLat, newLng)}`);
      markerRef.current.openPopup();
    }

    onLocationChange(newLat, newLng);
    onAddressChange?.(locationName);
    mapRef.current?.flyTo([newLat, newLng], PICKED_PLACE_ZOOM, { ...PICKED_PLACE_FLIGHT });

    search.setQuery(locationName);
    setShowResults(false);
    search.reset();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-neutral-700">{title ?? t('search:map.propertyLocation')}</p>
        <p className="text-xs text-neutral-500">{t('search:map.searchNavigatePin')}</p>
      </div>

      {/* Search box with geolocation button */}
      <div className="flex gap-2">
        <LocationSearchBox
          query={search.query}
          suggestions={search.suggestions}
          isSearching={search.isSearching}
          showResults={showResults}
          onType={(value) => { search.setQuery(value); setShowResults(true); }}
          onFocus={() => { if (search.suggestions.length > 0) setShowResults(true); }}
          onPick={(suggestion) => void handleResultSelect(suggestion)}
        />
        <LocateMeButton busy={isGettingLocation} onClick={locateNow} />
      </div>

      {/* Location error message */}
      {locationError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-xs text-red-800">{locationError}</p>
        </div>
      )}

      {/* Map */}
      <div className="relative">
        <div
          ref={mapContainerRef}
          className="w-full h-96 rounded-lg border-2 border-neutral-300 shadow-sm"
          style={{ zIndex: 0 }}
        />
        <MapTypeToggle value={mapType} onChange={showLayer} />
      </div>

      <PinDetails lat={lat} lng={lng} />
    </div>
  );
};

export default MapLocationPicker;
