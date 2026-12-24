/**
 * GoogleMapComponent - Thin wrapper that composes extracted sub-components
 *
 * This file orchestrates:
 * - useGoogleMap hook (all state, refs, effects, handlers)
 * - MapPopupOverlay (smart-positioned marker click popup)
 * - GoogleMapControls (desktop + mobile map controls, legend, layer toggles)
 * - GoogleMapMeasurement (measurement tool panel + save modal)
 * - Terrain tool (slope map for a drawn area: ../terrain)
 * - googleMapConstants (types, colors, styles)
 *
 * The core map rendering (GoogleMap, markers via AdvancedMarkerElement,
 * drawing rectangles, measurement shapes) lives here as it ties everything together.
 */

import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  GoogleMap,
  RectangleF,
  PolylineF,
  PolygonF,
  OverlayView,
  OverlayViewF,
} from '@react-google-maps/api';
import { HighlightedPropertiesProvider } from '@/src/features/map/presentation/context/HighlightedPropertiesContext';

// Extracted hook, sub-components, and constants
import { useGoogleMap, type GoogleMapComponentProps } from './useGoogleMap';
import MapPopupOverlay from './MapPopupOverlay';
import GoogleMapControls from './GoogleMapControls';
import GoogleMapMeasurement from './GoogleMapMeasurement';
import DrawAreaTip from './DrawAreaTip';
import PoiStatusPill from '../poi/PoiStatusPill';
import { mapContainerStyle } from './googleMapConstants';
import { SoftIcon } from '@/src/shared/illustrations';
import TerrainMapLayers from '../terrain/components/TerrainMapLayers';
import TerrainPanel from '../terrain/components/TerrainPanel';
import { useTerrainTool } from '../terrain/hooks/useTerrainTool';

/**
 * Main GoogleMapComponent - composes hook + sub-components
 */
const GoogleMapComponent: React.FC<GoogleMapComponentProps> = (props) => {
  const {
    onSaveSearch,
    isSaving,
    isAuthenticated,
    drawnBounds,
    onDrawComplete,
    isDrawing,
    onDrawStart,
    isMobile,
    onResetView,
    hideControls = false,
  } = props;

  const { t } = useTranslation(['search', 'common']);

  // All state, refs, effects, and handlers from the custom hook
  const hook = useGoogleMap(props);
  const listingCount = (props.clusters ?? []).reduce((sum, { count }) => sum + count, hook.validProperties.length);
  // Terrain (slope) tool: draw an area, see how steep it is and where to build.
  const terrain = useTerrainTool(hook.map, hook.showTerrain);

  // Loading states - early returns MUST come after all hooks
  if (hook.loadError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <div className="text-center p-4">
          <p className="text-red-500 font-semibold">{t('common:errors.errorLoadingGoogleMaps')}</p>
          <p className="text-gray-500 text-sm mt-2">{t('common:errors.checkApiKeyConfiguration')}</p>
        </div>
      </div>
    );
  }

  if (!hook.isLoaded) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-500 mt-3">{t('search:map.loading', 'Loading map...')}</p>
        </div>
      </div>
    );
  }

  return (
    <HighlightedPropertiesProvider properties={hook.validProperties}>
      {/* data-no-swipe-back: dragging the map pans it. */}
      <div className="w-full h-full relative overflow-hidden" data-no-swipe-back>
        {/* Core Google Map */}
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={hook.initialCenter}
          zoom={hook.initialZoom}
          onLoad={hook.onLoad}
          onUnmount={hook.onUnmount}
          onIdle={hook.onIdle}
          options={hook.mapOptions}
        >
          {/* Property popup overlay — smart-positioned (flips + clamps to edges) */}
          {hook.selectedProperty && (
            <MapPopupOverlay
              property={hook.selectedProperty}
              map={hook.map}
              onClose={() => hook.setSelectedProperty(null)}
              onViewDetails={() => hook.handleViewDetails(hook.selectedProperty!)}
              distanceLabel={hook.selectedPropertyDistanceLabel}
            />
          )}

          {/* Drawn bounds rectangle (saved area) */}
          {hook.googleDrawnBounds && !isDrawing && (
            <RectangleF
              bounds={hook.googleDrawnBounds}
              options={{
                strokeColor: '#0252CD',
                strokeOpacity: 1,
                strokeWeight: 3,
                fillColor: '#0252CD',
                fillOpacity: 0.2,
                clickable: false,
              }}
            />
          )}

          {/* Temporary drawing rectangle (while user is drawing) */}
          {hook.drawingRect && isDrawing && (
            <RectangleF
              bounds={hook.drawingRect}
              options={{
                strokeColor: '#0252CD',
                strokeOpacity: 1,
                strokeWeight: 2,
                // @ts-expect-error google maps strokeDashArray
                strokeDashArray: [5, 5],
                fillColor: '#0252CD',
                fillOpacity: 0.1,
                clickable: false,
              }}
            />
          )}

          {/* Measurement visualization (polygon or polyline) */}
          {hook.showMeasurement && hook.measurementPoints.length >= 2 && (
            <>
              {hook.measurementMode === 'area' && hook.measurementPoints.length >= 3 ? (
                <PolygonF
                  paths={hook.measurementPoints}
                  options={{
                    strokeColor: '#10b981',
                    strokeOpacity: 1,
                    strokeWeight: 3,
                    fillColor: '#10b981',
                    fillOpacity: 0.3,
                    clickable: false,
                  }}
                />
              ) : (
                <PolylineF
                  path={hook.measurementPoints}
                  options={{
                    strokeColor: '#10b981',
                    strokeOpacity: 1,
                    strokeWeight: 3,
                    clickable: false,
                  }}
                />
              )}
            </>
          )}

          {/* Measurement vertices — a dot per placed point, so the very first
              click is visible before any line or polygon can be drawn. Point
              objects keep their identity across renders, so the overlays aren't
              rebuilt on every render. */}
          {hook.showMeasurement && hook.measurementPoints.map((point, index) => (
            <OverlayViewF
              key={index}
              position={point}
              mapPaneName={OverlayView.OVERLAY_LAYER}
            >
              <div
                className="pointer-events-none w-3.5 h-3.5 rounded-full bg-white border-[3px] border-emerald-500 shadow"
                style={{ transform: 'translate(-50%, -50%)' }}
              />
            </OverlayViewF>
          ))}
          {hook.showTerrain && (
            <TerrainMapLayers map={hook.map} points={terrain.points} phase={terrain.phase} />
          )}
        </GoogleMap>

        {/* Debug info overlay — desktop only. Moves below the search dock when a
            search page shows one (`--map-dock-h`, see MapSearchDock). */}
        <div className="hidden sm:block absolute top-[calc(var(--map-dock-h,0px)+1rem)] left-4 z-[1001] transition-[top] duration-300 motion-reduce:transition-none bg-black/80 text-white text-[10px] font-mono px-2 py-1 rounded-md backdrop-blur-sm shadow-md">
          <span className="inline-flex items-center gap-0.5"><SoftIcon name="search" className="w-3.5 h-3.5" />{hook.zoom.toFixed(1)}/21 <SoftIcon name="pin" className="w-3.5 h-3.5 ml-1" />{hook.center.lat.toFixed(3)},{hook.center.lng.toFixed(3)} <SoftIcon name="home" className="w-3.5 h-3.5 ml-1" />{listingCount}</span>
        </div>

        <DrawAreaTip isDrawing={isDrawing} onCancel={onDrawStart} />
        <PoiStatusPill status={hook.poiStatus} />

        {/* Measurement Tool Panel + Save Modal */}
        <GoogleMapMeasurement
          showMeasurement={hook.showMeasurement}
          setShowMeasurement={hook.setShowMeasurement}
          measurementMode={hook.measurementMode}
          setMeasurementMode={hook.setMeasurementMode}
          measurementPoints={hook.measurementPoints}
          setMeasurementPoints={hook.setMeasurementPoints}
          measurementDistance={hook.measurementDistance}
          measurementArea={hook.measurementArea}
          measurementPerimeter={hook.measurementPerimeter}
          handleOpenSaveModal={hook.handleOpenSaveModal}
          handleQuickSave={hook.handleQuickSave}
          handleSaveMeasurementToBackend={hook.handleSaveMeasurementToBackend}
          isAuthenticated={isAuthenticated}
          showSaveModal={hook.showSaveModal}
          setShowSaveModal={hook.setShowSaveModal}
          pendingMeasurement={hook.pendingMeasurement}
          setPendingMeasurement={hook.setPendingMeasurement}
          savingMeasurement={hook.savingMeasurement}
          measurementName={hook.measurementName}
          setMeasurementName={hook.setMeasurementName}
          measurementAddress={hook.measurementAddress}
          setMeasurementAddress={hook.setMeasurementAddress}
          measurementNotes={hook.measurementNotes}
          setMeasurementNotes={hook.setMeasurementNotes}
          measurementSaveError={hook.measurementSaveError}
          setMeasurementSaveError={hook.setMeasurementSaveError}
          measurementCount={hook.measurementCount}
          measurementMaxAllowed={hook.measurementMaxAllowed}
          measurementIsPro={hook.measurementIsPro}
          isAtMeasurementLimit={hook.isAtMeasurementLimit}
        />

        {/* Terrain (slope) panel */}
        <AnimatePresence>
          {hook.showTerrain && <TerrainPanel tool={terrain} onClose={() => hook.setShowTerrain(false)} />}
        </AnimatePresence>

        {/* Map Controls (desktop + mobile, legend, layers, climate, drawing actions) */}
        <GoogleMapControls
          isMobile={isMobile}
          hideControls={hideControls}
          handleRecenter={hook.handleRecenter}
          handleResetView={onResetView}
          mapStyle={hook.mapStyle}
          setMapStyle={hook.setMapStyle}
          isDrawing={isDrawing}
          onDrawStart={onDrawStart}
          drawnBounds={drawnBounds}
          onDrawComplete={onDrawComplete}
          onSaveSearch={onSaveSearch}
          isSaving={isSaving}
          isAuthenticated={isAuthenticated}
          selectedClimateRisk={hook.selectedClimateRisk}
          setSelectedClimateRisk={hook.setSelectedClimateRisk}
          isClimateMenuOpen={hook.isClimateMenuOpen}
          setIsClimateMenuOpen={hook.setIsClimateMenuOpen}
          showOnlyPromoted={hook.showOnlyPromoted}
          setShowOnlyPromoted={hook.setShowOnlyPromoted}
          promotedCount={hook.promotedCount}
          show3DBuildings={hook.show3DBuildings}
          setShow3DBuildings={hook.setShow3DBuildings}
          showLandmarks={hook.showLandmarks}
          setShowLandmarks={hook.setShowLandmarks}
          showMeasurement={hook.showMeasurement}
          setShowMeasurement={hook.setShowMeasurement}
          showTerrain={hook.showTerrain}
          setShowTerrain={hook.setShowTerrain}
          showCadastre={hook.showCadastre}
          setShowCadastre={hook.setShowCadastre}
          isLegendOpen={hook.isLegendOpen}
          setIsLegendOpen={hook.setIsLegendOpen}
          isLayerMenuOpen={hook.isLayerMenuOpen}
          setIsLayerMenuOpen={hook.setIsLayerMenuOpen}
        />
      </div>
    </HighlightedPropertiesProvider>
  );
};

export default GoogleMapComponent;
