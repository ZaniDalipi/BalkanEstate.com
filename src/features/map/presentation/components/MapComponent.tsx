import React, { useEffect } from 'react';
import 'leaflet/dist/leaflet.css';

import { preloadGoogleMaps } from './GoogleMapsPreloader';

// Preload Google Maps API when map module is loaded (deferred from app startup)
preloadGoogleMaps();

import { useMapComponent, USE_GOOGLE_MAPS, type MapComponentProps } from './useMapComponent';
import { useDrawLoginGate } from './draw-gate/useDrawLoginGate';
import './map-shell/leafletDefaults';
import { GoogleMapView } from './map-shell/GoogleMapView';
import { MapLoadingTimeout } from './map-shell/MapLoadingTimeout';
import { LeafletMapView } from './map-shell/LeafletMapView';

/**
 * MapComponent
 *
 * Main map component for property search with:
 * - Interactive Leaflet map
 * - Property markers with popups
 * - Area drawing for custom search
 * - Street/Satellite view toggle
 * - Cadastral layer overlay
 * - User location centering
 * - Legend display
 *
 * The parts: map-shell/ (the Google view and its error boundary, the timeout
 * notice, the Leaflet view and its controls), map-behaviour/ (fly-to, events,
 * drawing, zoom tracking and snapping, fitting a saved area), and the markers.
 */
const MapComponent: React.FC<MapComponentProps> = (props) => {
  const { isAuthenticated, isDrawing, onDrawStart, onReady } = props;

  const hook = useMapComponent(props);
  // Logged-out users are asked to log in before drawing (only they can save the area).
  const drawGate = useDrawLoginGate({ isDrawing, isAuthenticated, onDrawStart });

  // Google reports ready itself (tiles + first pins). Leaflet fades its own
  // tiles in, and the timeout notice must be seen, so those are ready at once.
  const usesGoogle = USE_GOOGLE_MAPS && !hook.forceLeaflet && !hook.loadingTimedOut;
  useEffect(() => {
    if (!usesGoogle) onReady?.();
  }, [usesGoogle, onReady]);

  // Use Google Maps if API key is available and not forced to Leaflet
  if (USE_GOOGLE_MAPS && !hook.forceLeaflet) {
    // Show timeout message if loading took too long
    if (hook.loadingTimedOut) {
      return <MapLoadingTimeout t={hook.t} onFallback={hook.handleFallbackToLeaflet} />;
    }

    return <GoogleMapView props={props} drawGate={drawGate} onFallbackToLeaflet={hook.handleFallbackToLeaflet} />;
  }

  // Fallback to Leaflet-based map
  return <LeafletMapView props={props} hook={hook} drawGate={drawGate} />;
};

export default MapComponent;
