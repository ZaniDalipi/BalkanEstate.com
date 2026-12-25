import type L from 'leaflet';
import type { Property } from '@/src/shared/types/models';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { MAP_TILE_LAYERS } from '@/src/shared/map/mapStyles';

// Use the centralized map styles config
export const TILE_LAYERS = MAP_TILE_LAYERS;

// Available tile layer types from config
export type TileLayerType = keyof typeof MAP_TILE_LAYERS;

// Check if Google Maps API key is available
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;
export const USE_GOOGLE_MAPS = !!GOOGLE_MAPS_API_KEY;


export interface MapComponentProps {
  properties: Property[];
  /** Bubbles standing in for listings too many to draw; `properties` then holds the rest. */
  clusters?: readonly MapCluster[];
  /** Told when the map comes to rest, never while it is dragged. */
  onMapMove: (bounds: L.LatLngBounds, center: L.LatLng, zoom: number) => void;
  userLocation: [number, number] | null;
  onSaveSearch: () => void;
  isSaving: boolean;
  isAuthenticated: boolean;
  mapBounds: L.LatLngBounds | null;
  drawnBounds: L.LatLngBounds | null;
  onDrawComplete: (bounds: L.LatLngBounds | null) => void;
  isDrawing: boolean;
  onDrawStart: () => void;
  flyToTarget: { center: [number, number]; zoom: number } | null;
  onFlyComplete: () => void;
  onRecenter: () => void;
  onResetView?: () => void;
  isMobile: boolean;
  searchMode: 'manual' | 'ai';
  hoveredPropertyId?: string | null;
  /** Hide all map controls (for saved searches view) */
  hideControls?: boolean;
  /** Called once, when the map is ready to be seen: tiles painted and first pins built. */
  onReady?: () => void;
}
