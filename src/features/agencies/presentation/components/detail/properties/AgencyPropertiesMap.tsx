import React from 'react';
import { MapContainer, Marker, Popup } from 'react-leaflet';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyProperty } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { MapInvalidator, MapTiles, pinIcon } from './mapParts';
import PropertyMapPopup from './PropertyMapPopup';

/** Default centre when no listing has a position. */
const BALKANS = { lat: 42.0, lng: 21.0 };

interface AgencyPropertiesMapProps {
  /** Listings with a position. */
  located: AgencyProperty[];
  agencyPosition: { lat?: number; lng?: number };
  activeCount: number;
  soldCount: number;
}

/** The agency's listings on a map: green for sale, red sold. */
const AgencyPropertiesMap: React.FC<AgencyPropertiesMapProps> = ({ located, agencyPosition, activeCount, soldCount }) => {
  const t = useAgencyT();
  const first = located[0];
  const center: [number, number] = first
    ? [first.lat as number, first.lng as number]
    : [agencyPosition.lat ?? BALKANS.lat, agencyPosition.lng ?? BALKANS.lng];

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-6 md:p-8 mb-8 border border-slate-100">
      <div className="flex items-center gap-3 mb-6">
        <SoftIcon name="mapGrid" className="w-10 h-10 flex-shrink-0" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('agencyDetails:properties.map', 'Properties Map')}</h2>
          <p className="text-xs text-slate-500">
            ({t('agencyDetails:properties.activeCount', '{{count}} active', { count: activeCount })}, {t('agencyDetails:properties.soldCount', '{{count}} sold', { count: soldCount })})
          </p>
        </div>
      </div>
      <div className="rounded-xl overflow-hidden shadow-lg border border-slate-200">
        <MapContainer center={center} zoom={12} scrollWheelZoom={true} className="w-full h-[400px] md:h-[500px]" maxZoom={23} minZoom={3}>
          <MapTiles />
          <MapInvalidator />
          {located.map(property => (
            <Marker
              key={property.id || property._id}
              position={[property.lat as number, property.lng as number]}
              icon={pinIcon(property.status === 'sold' ? 'red' : 'green')}
            >
              <Popup><PropertyMapPopup property={property} /></Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      <div className="mt-4 flex items-center justify-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-emerald-500 rounded-full"></div>
          <span className="text-slate-600">{t('agencyDetails:properties.forSaleCount', 'For Sale ({{count}})', { count: activeCount })}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded-full"></div>
          <span className="text-slate-600">{t('agencyDetails:properties.soldCountLabel', 'Sold ({{count}})', { count: soldCount })}</span>
        </div>
      </div>
    </div>
  );
};

export default AgencyPropertiesMap;
