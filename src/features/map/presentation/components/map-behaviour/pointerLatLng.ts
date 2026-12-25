import L from 'leaflet';

/** Where a mouse or touch event points on the map, measured from the map's container (not the viewport). */
export function pointerLatLng(map: L.Map, mapContainer: HTMLElement, e: MouseEvent | TouchEvent): L.LatLng {
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
  const rect = mapContainer.getBoundingClientRect();
  const point = map.containerPointToLayerPoint(L.point(clientX - rect.left, clientY - rect.top));
  return map.layerPointToLatLng(point);
}
