/** Props of the map controls, shared by GoogleMapControls and its phone variant. */

import type L from 'leaflet';
import type { MapStyleType, ClimateRiskType } from '../../domain/mapLayers';

export interface GoogleMapControlsProps {
  isMobile: boolean;
  hideControls: boolean;

  // Recenter
  handleRecenter: () => void;
  handleResetView?: () => void;

  // Map style
  mapStyle: MapStyleType;
  setMapStyle: (style: MapStyleType) => void;

  // Drawing
  isDrawing: boolean;
  onDrawStart: () => void;
  drawnBounds: L.LatLngBounds | null;
  onDrawComplete: (bounds: L.LatLngBounds | null) => void;
  onSaveSearch: () => void;
  isSaving: boolean;
  isAuthenticated: boolean;

  // Climate
  selectedClimateRisk: ClimateRiskType;
  setSelectedClimateRisk: (risk: ClimateRiskType) => void;
  isClimateMenuOpen: boolean;
  setIsClimateMenuOpen: (open: boolean) => void;

  // Promoted
  showOnlyPromoted: boolean;
  setShowOnlyPromoted: (show: boolean) => void;
  promotedCount: number;

  // 3D Buildings
  show3DBuildings: boolean;
  setShow3DBuildings: (show: boolean) => void;

  // Landmarks
  showLandmarks: boolean;
  setShowLandmarks: (show: boolean) => void;

  // Measurement
  showMeasurement: boolean;
  setShowMeasurement: (show: boolean) => void;

  // Terrain (slope) tool
  showTerrain: boolean;
  setShowTerrain: (show: boolean) => void;

  // Cadastre
  showCadastre: boolean;
  setShowCadastre: (show: boolean) => void;

  // Legend
  isLegendOpen: boolean;
  setIsLegendOpen: (open: boolean) => void;

  // Layer menu (mobile)
  isLayerMenuOpen: boolean;
  setIsLayerMenuOpen: (open: boolean) => void;
}
