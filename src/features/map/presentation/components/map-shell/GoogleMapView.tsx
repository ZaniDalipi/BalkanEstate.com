import React from 'react';
// Imported directly (not lazy loaded) so the Google map shows at once.
import GoogleMapComponent from '../GoogleMapComponent';
import DrawLoginGate from '../draw-gate/DrawLoginGate';
import type { useDrawLoginGate } from '../draw-gate/useDrawLoginGate';
import type { MapComponentProps } from '../useMapComponent';
import { MapErrorBoundary } from './MapErrorBoundary';

/** The Google map inside its error boundary, with the draw sign-in prompt. */
export const GoogleMapView: React.FC<{
  props: MapComponentProps;
  drawGate: ReturnType<typeof useDrawLoginGate>;
  onFallbackToLeaflet: () => void;
}> = ({ props, drawGate, onFallbackToLeaflet }) => {
  const {
    properties,
    onMapMove,
    userLocation,
    onSaveSearch,
    isSaving,
    isAuthenticated,
    mapBounds,
    drawnBounds,
    onDrawComplete,
    isDrawing,
    flyToTarget,
    onFlyComplete,
    onRecenter,
    onResetView,
    isMobile,
    searchMode,
    hoveredPropertyId,
    hideControls = false,
    onReady,
  } = props;

  return (
    <MapErrorBoundary onFallbackToLeaflet={onFallbackToLeaflet}>
      <GoogleMapComponent
        properties={properties}
        clusters={props.clusters}
        onMapMove={onMapMove}
        userLocation={userLocation}
        onSaveSearch={onSaveSearch}
        isSaving={isSaving}
        isAuthenticated={isAuthenticated}
        mapBounds={mapBounds}
        drawnBounds={drawnBounds}
        onDrawComplete={onDrawComplete}
        isDrawing={isDrawing}
        onDrawStart={drawGate.requestDraw}
        flyToTarget={flyToTarget}
        onFlyComplete={onFlyComplete}
        onRecenter={onRecenter}
        onResetView={onResetView}
        isMobile={isMobile}
        searchMode={searchMode}
        hoveredPropertyId={hoveredPropertyId}
        hideControls={hideControls}
        onReady={onReady}
      />
      <DrawLoginGate gate={drawGate} />
    </MapErrorBoundary>
  );
};
