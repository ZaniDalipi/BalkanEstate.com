/** The pill marker of a nearby place in the 3D view. */
import { softIconHtml } from '@/src/shared/illustrations';
import { escapeHtml, type NearbyPoi } from '../../domain/nearbyPois';

export function nearbyPoiMarkerElement(poi: NearbyPoi): HTMLDivElement {
  const markerEl = document.createElement('div');
  markerEl.style.cssText = 'cursor: pointer;';
  markerEl.innerHTML = `
    <div class="poi-inner" style="
      display: flex;
      align-items: center;
      gap: 4px;
      background: white;
      padding: 3px 8px 3px 4px;
      border-radius: 20px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      border: 2px solid ${poi.category.color}30;
      font-size: 11px;
      white-space: nowrap;
      max-width: 180px;
      transition: transform 0.2s, box-shadow 0.2s;
    ">
      ${softIconHtml(poi.category.icon, 18, 'vertical-align:middle;flex-shrink:0;')}
      <div style="overflow: hidden;">
        <div style="font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px; font-size: 10px;">
          ${escapeHtml(poi.name)}
        </div>
        <div style="font-size: 9px; color: #94a3b8;">${escapeHtml(String(poi.dist))}m</div>
      </div>
    </div>
  `;
  const innerEl = markerEl.querySelector('.poi-inner') as HTMLElement;
  markerEl.addEventListener('mouseenter', () => { if (innerEl) { innerEl.style.transform = 'scale(1.15)'; innerEl.style.boxShadow = '0 4px 12px rgba(0,0,0,0.25)'; } markerEl.style.zIndex = '100'; });
  markerEl.addEventListener('mouseleave', () => { if (innerEl) { innerEl.style.transform = 'scale(1)'; innerEl.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)'; } markerEl.style.zIndex = '1'; });
  return markerEl;
}
