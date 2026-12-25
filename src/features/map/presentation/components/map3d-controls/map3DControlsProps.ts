import type { UseShadowTimelapseReturn } from '../../hooks/useShadowTimelapse';
import type { MapDestination } from '@/shared/map/mapDestination';
import type { ShadowLayerStatus } from '../BuildingShadowLayer';

export interface Map3DControlsProps {
  // State
  is3DMode: boolean;
  showShadows: boolean;
  showFloorLabels: boolean;
  showTimelapse: boolean;
  show360Tour: boolean;
  showFloorIndicator: boolean;
  isEnteringBuilding: boolean;
  enableShadowTimelapse: boolean;

  // Property info
  hasFloorInfo: boolean;
  has360Tour: boolean;
  floorNumber?: number;
  totalFloors?: number;
  virtualTour360Url?: string;
  propertyType?: string;

  // POI
  showPOI?: boolean;

  // Handlers
  toggle3DMode: () => void;
  setShowShadows: (value: boolean) => void;
  setShowFloorLabels: (value: boolean) => void;
  setShowTimelapse: (value: boolean) => void;
  setShowFloorIndicator: (value: boolean) => void;
  setShowPOI?: (value: boolean) => void;
  flyToProperty: () => void;
  handleEnterBuilding: () => void;
  onNavigateToMap?: () => void;
  /**
   * Which full map `onNavigateToMap` opens. Drives the button's label and
   * accent colour; falls back to the neutral "Full Map" when the caller does
   * not know the market (e.g. the seller's own listing preview).
   */
  mapDestination?: MapDestination;

  // Timelapse
  timelapse: UseShadowTimelapseReturn;
  /** Day the sun simulation runs for (local calendar date). */
  shadowDate?: Date;
  setShadowDate?: (date: Date) => void;
  /** Current simulated sun position, degrees. */
  sunPosition?: { azimuth: number; altitude: number };
  /** Whether the GPU shadow layer is running, and on how many buildings. */
  shadowStatus?: ShadowLayerStatus;
}
