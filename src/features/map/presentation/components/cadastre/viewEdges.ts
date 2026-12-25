import type L from 'leaflet';
import type { ViewEdges } from '../../../domain/cadastreRequests';

/** The map view's edges, for the cadastre requests. */
export function viewEdges(map: L.Map): ViewEdges {
  const bounds = map.getBounds();
  return { south: bounds.getSouth(), west: bounds.getWest(), north: bounds.getNorth(), east: bounds.getEast() };
}
