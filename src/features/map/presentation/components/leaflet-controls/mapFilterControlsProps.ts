import type React from 'react';
import type L from 'leaflet';
import type { Season } from '../../../domain/sunArc';
import type { MapOptionType, ClimateRiskType } from '../MapOptionsPanel';
import type { TileLayerType } from '../useMapComponent';

/** Everything the leaflet map's control layer shows and changes. */
export interface MapFilterControlsProps {
  isMobile: boolean;
  hideControls: boolean;

  // Map state
  mapType: TileLayerType;
  setMapType: React.Dispatch<React.SetStateAction<TileLayerType>>;
  isLegendOpen: boolean;
  setIsLegendOpen: React.Dispatch<React.SetStateAction<boolean>>;
  showCadastre: boolean;
  setShowCadastre: React.Dispatch<React.SetStateAction<boolean>>;
  showLandmarks: boolean;
  setShowLandmarks: React.Dispatch<React.SetStateAction<boolean>>;
  show3DBuildings: boolean;
  setShow3DBuildings: React.Dispatch<React.SetStateAction<boolean>>;
  showMeasurement: boolean;
  setShowMeasurement: React.Dispatch<React.SetStateAction<boolean>>;
  isLayerMenuOpen: boolean;
  setIsLayerMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;

  // Map options
  isMapOptionsOpen: boolean;
  setIsMapOptionsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedMapOption: MapOptionType;
  selectedClimateRisk: ClimateRiskType;
  handleMapOptionChange: (option: MapOptionType) => void;
  handleClimateRiskChange: (risk: ClimateRiskType) => void;

  // Drawing
  isDrawing: boolean;
  onDrawStart: () => void;
  drawnBounds: L.LatLngBounds | null;
  onDrawComplete: (bounds: L.LatLngBounds | null) => void;

  // Auth & save
  isAuthenticated: boolean;
  onSaveSearch: () => void;
  isSaving: boolean;
  onRecenter: () => void;
  onResetView?: () => void;

  // Display info
  currentZoom: number;
  mapCenterLat: number;
  mapCenterLng: number;

  // 3D/Sun
  shadowDateTime: Date;
  handleShadowTimeChange: (dateTime: Date) => void;
  handleSeasonChange: (season: Season) => void;
  selectedSeason: Season;
  isManualTimeControl: boolean;
}
