import { useCallback, useEffect, useState } from 'react';
import type { MapOptionType, ClimateRiskType } from '../MapOptionsPanel';
import type { TileLayerType } from './mapComponentProps';

/**
 * The tiles and layers the map shows: the tile type (satellite while
 * measuring or from a measurement link), the legend, cadastre, landmarks, 3D
 * buildings, the phone layer menu, and the map options panel with climate risk.
 */
export function useMapLayers(isMobile: boolean) {
  // Default to 'street' - Google Maps street view as per Zillow-style implementation
  const [mapType, setMapType] = useState<TileLayerType>('street' as TileLayerType);
  const [isLegendOpen, setIsLegendOpen] = useState(false); // Legend closed by default, user can open it
  const [showCadastre, setShowCadastre] = useState(false);
  const [showHeatMap] = useState(false);
  const [showLandmarks, setShowLandmarks] = useState(false); // Landmarks off by default
  const [show3DBuildings, setShow3DBuildings] = useState(false); // Toggle for 3D buildings
  const [showMeasurement, setShowMeasurement] = useState(false); // Toggle for measurement tool
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false); // Mobile FAB layer menu

  // Zillow-style Map Options state
  const [isMapOptionsOpen, setIsMapOptionsOpen] = useState(false); // Map options panel visibility
  const [selectedMapOption, setSelectedMapOption] = useState<MapOptionType>('streetview'); // Default to Street view
  const [selectedClimateRisk, setSelectedClimateRisk] = useState<ClimateRiskType>('none'); // No climate risk by default

  // Check URL params for measurementId to auto-enable measurement tool
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const measurementId = searchParams.get('measurementId');
    if (measurementId) {
      // Enable measurement tool - it will fetch the data from backend
      setShowMeasurement(true);
      // Switch to satellite view for better measurement visibility
      setMapType('satellite');
    }
  }, []);

  // Auto-switch to satellite view when measurement tool is enabled
  useEffect(() => {
    if (showMeasurement) {
      setMapType('satellite');
    }
  }, [showMeasurement]);

  // Sync map option selection with actual tile layer type
  useEffect(() => {
    // Map the Zillow-style options to actual tile layer types
    const mapOptionToTileLayer: Record<MapOptionType, TileLayerType> = {
      automatic: 'voyager', // Automatic uses the colorful neighborhood view
      satellite: 'satellite',
      streetview: 'street', // Street view uses Google Maps street layer
    };
    setMapType(mapOptionToTileLayer[selectedMapOption]);
  }, [selectedMapOption]);

  // Handle map option change (from MapOptionsPanel)
  const handleMapOptionChange = useCallback((option: MapOptionType) => {
    setSelectedMapOption(option);
    // Close the panel after selection on mobile
    if (isMobile) {
      setIsMapOptionsOpen(false);
    }
  }, [isMobile]);

  // Handle climate risk change (from MapOptionsPanel)
  const handleClimateRiskChange = useCallback((risk: ClimateRiskType) => {
    setSelectedClimateRisk(risk);
  }, []);

  return {
    mapType,
    setMapType,
    isLegendOpen,
    setIsLegendOpen,
    showCadastre,
    setShowCadastre,
    showHeatMap,
    showLandmarks,
    setShowLandmarks,
    show3DBuildings,
    setShow3DBuildings,
    showMeasurement,
    setShowMeasurement,
    isLayerMenuOpen,
    setIsLayerMenuOpen,
    isMapOptionsOpen,
    setIsMapOptionsOpen,
    selectedMapOption,
    selectedClimateRisk,
    handleMapOptionChange,
    handleClimateRiskChange,
  };
}
