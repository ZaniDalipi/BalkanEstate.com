import { parcelFields, type CadastreFeature } from '../../../domain/cadastreParcel';

/**
 * The popup for a parcel: id, area, label and municipality where known, and a
 * "Select Parcel" button that sends the parcel's properties out as a
 * `parcel-details` window event.
 */
export function parcelPopupHtml(feature: CadastreFeature): string {
  const props = feature.properties || {};

  // INSPIRE and various cadastre systems use different property names
  const fields = parcelFields(props);
  const parcelId = fields.parcelId || 'N/A';
  const { area, label, municipality } = fields;

  // Format area if available
  const areaStr = area ? `${Number(area).toLocaleString()} m²` : null;

  return `
      <div class="p-2 min-w-[180px]">
        <h3 class="font-bold text-base mb-2">Cadastre Parcel</h3>
        <div class="space-y-1 text-sm">
          <div><strong>ID:</strong> ${parcelId}</div>
          ${areaStr ? `<div><strong>Area:</strong> ${areaStr}</div>` : ''}
          ${label ? `<div><strong>Label:</strong> ${label}</div>` : ''}
          ${municipality ? `<div><strong>Municipality:</strong> ${municipality}</div>` : ''}
        </div>
        <button
          onclick="event.stopPropagation(); window.dispatchEvent(new CustomEvent('parcel-details', { detail: ${JSON.stringify(props).replace(/"/g, '&quot;')} }))"
          class="mt-2 w-full bg-blue-600 text-white py-1 px-3 rounded hover:bg-blue-700 text-sm"
        >
          Select Parcel
        </button>
      </div>
    `;
}
