import L from 'leaflet';
import { entranceFlight } from '../../../../domain/markerPlacement';

/**
 * Wrap a Leaflet divIcon with an entrance fly-in animation wrapper.
 * Each marker flies in from a unique direction using golden-angle distribution
 * for a visually appealing starburst scatter-gather effect.
 */
export const wrapIconWithEntrance = (icon: L.DivIcon, index: number, total: number): L.DivIcon => {
  const { flyX, flyY, flyR, delay } = entranceFlight(index, total);

  const opts = icon.options;
  const wrappedHtml = `<div class="marker-entrance-fly" style="--fly-x:${flyX}px;--fly-y:${flyY}px;--fly-r:${flyR}deg;--fly-delay:${delay}ms">${opts.html || ''}</div>`;

  return L.divIcon({
    html: wrappedHtml,
    className: opts.className,
    iconSize: opts.iconSize,
    iconAnchor: opts.iconAnchor,
    popupAnchor: opts.popupAnchor,
  });
};
