import React from 'react';
import { MapContainer, Marker, Popup } from 'react-leaflet';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { MapCenterUpdater, MapInvalidator, MapTiles, pinIcon } from './mapParts';

/** Where the agency is, with its logo and address in the pin's popup. */
const AgencyServiceAreaMap: React.FC<{ agency: AgencyDetail; lat: number; lng: number }> = ({ agency, lat, lng }) => {
  const t = useAgencyT();
  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-6 md:p-8 mb-8 border border-slate-100">
      <div className="flex items-center gap-3 mb-6">
        <SoftIcon name="pin" className="w-10 h-10 flex-shrink-0" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('agencyDetails:properties.serviceAreaLocation', 'Service Area Location')}</h2>
          <p className="text-xs text-slate-500">{agency.city}, {agency.country}</p>
        </div>
      </div>
      <div className="rounded-xl overflow-hidden shadow-lg border border-slate-200">
        <MapContainer center={[lat, lng]} zoom={13} scrollWheelZoom={true} className="w-full h-80" maxZoom={23} minZoom={3}>
          <MapTiles />
          <MapInvalidator />
          <MapCenterUpdater lat={lat} lng={lng} />
          <Marker position={[lat, lng]} icon={pinIcon('blue')}>
            <Popup>
              <div className="text-center min-w-[200px]">
                {agency.logo && (
                  <div className="w-16 h-16 rounded-full mx-auto mb-3 overflow-hidden border-2 border-slate-300 flex-shrink-0">
                    <img src={optimizeImageUrl(agency.logo, { width: 128 }) || agency.logo} alt={agency.name} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                )}
                <h3 className="font-bold text-slate-900">{agency.name}</h3>
                {agency.address && <p className="text-sm text-slate-600 mt-1">{agency.address}</p>}
                <p className="text-sm font-medium text-slate-700">{agency.city}, {agency.country}</p>
              </div>
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
};

export default AgencyServiceAreaMap;
