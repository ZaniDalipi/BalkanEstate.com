import React from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getTileLayer } from '@/src/shared/map/mapStyles';
import type { ComparableV2 } from '../../../domain/valuationV2Types';

interface Props { items: ComparableV2[]; centre: { lat: number; lng: number } | null; label: string }

/** Approximate positions (about 100 m) of the comparables around the property. */
const ComparablesMap: React.FC<Props> = ({ items, centre, label }) => {
  const points = items.map((c) => [c.approxLat, c.approxLng] as [number, number]);
  const first = centre ? [centre.lat, centre.lng] as [number, number] : points[0];
  if (!first) return null;
  const tiles = getTileLayer('positron');
  return (
    <div className="h-64 overflow-hidden rounded-2xl ring-1 ring-slate-900/10 sm:h-80" role="region" aria-label={label}>
      <MapContainer center={first} zoom={14} scrollWheelZoom={false} className="h-full w-full" bounds={points.length > 1 ? [...points, first] : undefined}>
        <TileLayer url={tiles.url} attribution={tiles.attribution} maxNativeZoom={tiles.maxNativeZoom} maxZoom={tiles.maxZoom} />
        {centre && <CircleMarker center={[centre.lat, centre.lng]} radius={10} pathOptions={{ color: '#1d4ed8', fillColor: '#2563eb', fillOpacity: 0.9 }} />}
        {items.map((c, i) => (
          <CircleMarker key={c.id} center={[c.approxLat, c.approxLng]} radius={7} pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#38bdf8', fillOpacity: 0.9 }}>
            <Tooltip>{i + 1}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
};

export default ComparablesMap;
