/** The Google map's cadastre info window: the parcel under the click, as HTML. */
import { softIconHtml } from '@/src/shared/illustrations';
import { extraParcelEntries, parcelFields, type CadastreFeature } from '../../domain/cadastreParcel';

const row = (label: string, value: string, extraStyle = '') =>
  `<tr><td style="color:#888;padding:2px 8px 2px 0;white-space:nowrap;${extraStyle}">${label}</td><td style="font-weight:600;">${value}</td></tr>`;

/** The info window for the first parcel, or null when the server found none. */
export function cadastreInfoHtml(features: CadastreFeature[], attribution: string): string | null {
  if (features.length === 0) return null;
  const props = features[0].properties || {};
  const { parcelId, area, label, municipality } = parcelFields(props);
  const areaStr = area ? `${Number(area).toLocaleString()} m²` : '';
  const rows = [
    parcelId && row('Parcel ID', parcelId),
    areaStr && row('Area', areaStr),
    label && row('Label', label),
    municipality && row('Municipality', municipality),
  ].filter(Boolean);

  // Show all other properties the user might find useful
  const extraRows = extraParcelEntries(props)
    .map(([key, val]) => row(key.replace(/_/g, ' '), String(val), 'text-transform:capitalize;'));

  const allRows = [...rows, ...extraRows];

  return `
            <div style="font-family:system-ui,-apple-system,sans-serif;font-size:13px;min-width:200px;">
              <div style="font-weight:700;font-size:15px;margin-bottom:8px;padding-bottom:6px;border-bottom:2px solid #e5720e;color:#333;">
                ${softIconHtml('clipboard', 18, 'vertical-align:-4px;margin-right:4px;')}Cadastre Parcel
              </div>
              ${allRows.length > 0 ? `<table style="border-collapse:collapse;">${allRows.join('')}</table>` : '<div style="color:#888;">No details available for this location</div>'}
              <div style="margin-top:8px;font-size:11px;color:#999;">${attribution}</div>
            </div>`;
}
