import React from 'react';
import MapFilterControls from '../MapFilterControls';
import type { MapComponentProps, UseMapComponentReturn } from '../useMapComponent';

/** The Leaflet map's buttons and panels, fed from the map hook. */
export const LeafletMapControls: React.FC<{
  props: MapComponentProps;
  hook: UseMapComponentReturn;
  onDrawStart: () => void;
}> = ({ props, hook, onDrawStart }) => {
  const { isMobile, hideControls = false, isDrawing, drawnBounds, onDrawComplete, isAuthenticated, onSaveSearch, isSaving, onRecenter, onResetView } = props;

  return (
      <MapFilterControls
        isMobile={isMobile}
        hideControls={hideControls}
        mapType={hook.mapType}
        setMapType={hook.setMapType}
        isLegendOpen={hook.isLegendOpen}
        setIsLegendOpen={hook.setIsLegendOpen}
        showCadastre={hook.showCadastre}
        setShowCadastre={hook.setShowCadastre}
        showLandmarks={hook.showLandmarks}
        setShowLandmarks={hook.setShowLandmarks}
        show3DBuildings={hook.show3DBuildings}
        setShow3DBuildings={hook.setShow3DBuildings}
        showMeasurement={hook.showMeasurement}
        setShowMeasurement={hook.setShowMeasurement}
        isLayerMenuOpen={hook.isLayerMenuOpen}
        setIsLayerMenuOpen={hook.setIsLayerMenuOpen}
        isMapOptionsOpen={hook.isMapOptionsOpen}
        setIsMapOptionsOpen={hook.setIsMapOptionsOpen}
        selectedMapOption={hook.selectedMapOption}
        selectedClimateRisk={hook.selectedClimateRisk}
        handleMapOptionChange={hook.handleMapOptionChange}
        handleClimateRiskChange={hook.handleClimateRiskChange}
        isDrawing={isDrawing}
        onDrawStart={onDrawStart}
        drawnBounds={drawnBounds}
        onDrawComplete={onDrawComplete}
        isAuthenticated={isAuthenticated}
        onSaveSearch={onSaveSearch}
        isSaving={isSaving}
        onRecenter={onRecenter}
        onResetView={onResetView}
        currentZoom={hook.currentZoom}
        mapCenterLat={hook.mapCenterLat}
        mapCenterLng={hook.mapCenterLng}
        shadowDateTime={hook.shadowDateTime}
        handleShadowTimeChange={hook.handleShadowTimeChange}
        handleSeasonChange={hook.handleSeasonChange}
        selectedSeason={hook.selectedSeason}
        isManualTimeControl={hook.isManualTimeControl}
      />
  );
};
