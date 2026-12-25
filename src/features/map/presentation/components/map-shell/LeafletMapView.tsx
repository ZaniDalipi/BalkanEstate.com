import React from 'react';
import { MapContainer, TileLayer, Rectangle } from 'react-leaflet';
import { FlyToController } from '../map-behaviour/FlyToController';
import { MapEvents } from '../map-behaviour/MapEvents';
import { MapDrawEvents } from '../map-behaviour/MapDrawEvents';
import { ZoomTracker } from '../map-behaviour/ZoomTracker';
import { ZoomSnapAdjuster } from '../map-behaviour/ZoomSnapAdjuster';
import { FitBoundsHandler } from '../map-behaviour/FitBoundsHandler';
import { HighlightedPropertiesProvider } from '@/src/features/map/presentation/context/HighlightedPropertiesContext';
import { TILE_LAYERS, type MapComponentProps, type UseMapComponentReturn } from '../useMapComponent';
import MapPropertyMarkers from '../MapPropertyMarkers';
import ServerClusterMarkers from '../ServerClusterMarkers';
import DrawAreaTip from '../DrawAreaTip';
import DrawLoginGate from '../draw-gate/DrawLoginGate';
import type { useDrawLoginGate } from '../draw-gate/useDrawLoginGate';
import { BALKAN_BOUNDS } from './leafletDefaults';
import { LeafletMapControls } from './LeafletMapControls';

/** The Leaflet map (used without a Google key, or when the user picks it): tiles, markers, drawing and controls. */
export const LeafletMapView: React.FC<{
  props: MapComponentProps;
  hook: UseMapComponentReturn;
  drawGate: ReturnType<typeof useDrawLoginGate>;
}> = ({ props, hook, drawGate }) => {
  const { mapBounds, drawnBounds, onDrawComplete, isDrawing, onDrawStart, flyToTarget, onFlyComplete, isMobile, searchMode, hoveredPropertyId } = props;

  return (
    <HighlightedPropertiesProvider properties={hook.propertiesInView}>
      <div className={`w-full h-full relative overflow-hidden ${hook.show3DBuildings ? 'map-3d-perspective-container' : ''}`}>
      <MapContainer
        center={hook.center}
        zoom={hook.zoom}
        scrollWheelZoom={true}
        className={`w-full h-full ${hook.show3DBuildings ? 'map-3d-active' : 'map-3d-inactive'}`}
        maxZoom={21}
        minZoom={6}
        zoomControl={false}
        maxBounds={BALKAN_BOUNDS}
        maxBoundsViscosity={0.5}
        preferCanvas={true}
        // Ultra-smooth continuous zoom
        zoomSnap={0.1}
        zoomDelta={0.1}
        wheelPxPerZoomLevel={80}
        wheelDebounceTime={40}
        zoomAnimation={true}
        fadeAnimation={true}
        markerZoomAnimation={true}
        touchZoom={isMobile ? 'center' : true}
        bounceAtZoomLimits={false}
      >
        <FlyToController target={flyToTarget} onComplete={onFlyComplete} />
        <MapEvents onMove={hook.handleMapMoveWithCenter} mapBounds={mapBounds} searchMode={searchMode} />
        <ZoomTracker onZoomChange={hook.setCurrentZoom} />
        <ZoomSnapAdjuster currentZoom={hook.currentZoom} />
        <FitBoundsHandler drawnBounds={drawnBounds} />
        <MapDrawEvents isDrawing={isDrawing} onDrawComplete={onDrawComplete} />
        {/* ZoomBased3DBuildings removed - user has manual control via toggle button */}
        {drawnBounds && !isDrawing && (
          <Rectangle
            bounds={drawnBounds}
            pathOptions={{
              color: '#0252CD',
              weight: 3,
              fillOpacity: 0.2,
              fillColor: '#0252CD',
            }}
          />
        )}
        <TileLayer
          key={hook.mapType}
          attribution={TILE_LAYERS[hook.mapType].attribution}
          url={TILE_LAYERS[hook.mapType].url}
          maxZoom={TILE_LAYERS[hook.mapType].maxZoom}
          maxNativeZoom={TILE_LAYERS[hook.mapType].maxNativeZoom}
          // Preload LOTS of tiles - always keep map visible
          keepBuffer={12}
          updateWhenIdle={false}
          updateWhenZooming={true}
          updateInterval={150}
          className="map-tiles"
        />
        <ServerClusterMarkers clusters={props.clusters} />
        <MapPropertyMarkers
          propertiesInView={hook.propertiesInView}
          onPopupClick={hook.handlePopupClick}
          hoveredPropertyId={hoveredPropertyId}
          showHeatMap={hook.showHeatMap}
          show3DBuildings={hook.show3DBuildings}
          shadowDateTime={hook.shadowDateTime}
          showLandmarks={hook.showLandmarks}
          showCadastre={hook.showCadastre}
          mapType={hook.mapType}
          selectedClimateRisk={hook.selectedClimateRisk}
          showMeasurement={hook.showMeasurement}
          onMeasurementClose={() => hook.setShowMeasurement(false)}
          userLocation={hook.userLocation}
        />
      </MapContainer>

        <DrawAreaTip isDrawing={isDrawing} onCancel={onDrawStart} />
        <DrawLoginGate gate={drawGate} />

        <LeafletMapControls props={props} hook={hook} onDrawStart={drawGate.requestDraw} />
      </div>
    </HighlightedPropertiesProvider>
  );
};
