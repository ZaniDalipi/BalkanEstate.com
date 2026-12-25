import { softIconHtml } from '@/src/shared/illustrations';
import type { BuildingInfo } from './osmBuildings';

/** The popup for a clicked building: its name, type and height (from metres or floors). */
export function buildingPopupHtml(info: BuildingInfo): string {
  const heightInfo = info.height ? `${Math.round(info.height)}m` : info.levels ? `~${info.levels * 3}m (${info.levels} floors)` : 'Unknown';
  const typeInfo = info.type || 'Building';
  const nameInfo = info.name ? `<strong>${info.name}</strong><br/>` : '';

  return `
      <div style="min-width: 150px; font-family: system-ui, -apple-system, sans-serif;">
        ${nameInfo}
        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
          ${softIconHtml('building', 18)}
          <span style="font-weight: 500; color: #374151;">${typeInfo}</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px; color: #6b7280; font-size: 13px;">
          ${softIconHtml('ruler', 16)}
          <span>Height: ${heightInfo}</span>
        </div>
      </div>
    `;
}
