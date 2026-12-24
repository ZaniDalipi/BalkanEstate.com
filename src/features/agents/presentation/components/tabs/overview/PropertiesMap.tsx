import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Agent, Property } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { formatPrice } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { markerColorOf, withPosition } from '../../../../domain/agentListings';
import MapInvalidator from '../MapInvalidator';
import { colouredPin, GOOGLE_TILES } from '../mapMarkers';

interface Props {
  agent: Agent;
  properties: Property[];
  activeCount: number;
  soldCount: number;
  rentedCount: number;
  onViewProperty: (propertyId: string) => void;
}

/** The agent's listings on a map (green for sale, red sold, orange rented); a popup opens each one. */
const PropertiesMap: React.FC<Props> = ({ agent, properties, activeCount, soldCount, rentedCount, onViewProperty }) => {
  const { t } = useTranslation(['agents']);
  const placed = withPosition(properties);
  const first = placed[0];
  if (placed.length === 0) return null;
  return (
    <div>
        <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <SoftIcon name="mapGrid" className="w-7 h-7 sm:w-8 sm:h-8" />
            {t('profilePage.propertiesMap.title')}
            <span className="text-sm font-normal text-gray-600 ml-2">
                ({activeCount} {t('profilePage.propertiesMap.active')}, {soldCount} {t('profilePage.propertiesMap.sold')}{rentedCount > 0 ? `, ${rentedCount} ${t('profilePage.propertiesMap.rented', 'Rented')}` : ''})
            </span>
        </h3>
        <div className="rounded-xl overflow-hidden shadow-lg border border-gray-200">
            <MapContainer
                center={first ? [first.lat!, first.lng!] : [agent.lat ?? 42.0, agent.lng ?? 21.0]}
                zoom={12}
                scrollWheelZoom={true}
                className="w-full h-[400px] sm:h-[500px]"
                maxZoom={23}
                minZoom={3}
            >
                <TileLayer {...GOOGLE_TILES} />
                <MapInvalidator />
                {placed.map((property) => (
                    <Marker
                        key={property.id}
                        position={[property.lat!, property.lng!]}
                        icon={colouredPin(markerColorOf(property.status))}
                    >
                        <Popup minWidth={200} maxWidth={220}>
                            <div
                                className="cursor-pointer overflow-hidden"
                                style={{ width: 200, maxWidth: '100%' }}
                                onClick={() => {
                                    const propertyId = property.id || (property as { _id?: string })._id || '';
                                    onViewProperty(propertyId);
                                }}
                            >
                                {property.imageUrl && (
                                    <div className="w-full h-28 overflow-hidden">
                                        <img src={optimizeImageUrl(property.imageUrl, { width: 480 }) || property.imageUrl} alt={property.address} className="w-full h-full object-cover" loading="lazy" decoding="async" />
                                    </div>
                                )}
                                <div className="p-2.5">
                                    <p className="font-bold text-sm mb-0.5 truncate">{property.address}</p>
                                    <p className="text-xs text-gray-500 truncate mb-1">{property.city}, {property.country}</p>
                                    <p className="font-bold text-blue-600 text-sm mb-1.5">{formatPrice(property.price, property.country)}</p>
                                    <div className="flex gap-1.5 text-[11px] text-gray-600 mb-2 flex-wrap">
                                        {property.propertyType !== 'land' && (
                                            <>
                                                <span>{property.beds} {t('profilePage.propertiesMap.beds')}</span>
                                                <span>•</span>
                                                <span>{property.baths} {t('profilePage.propertiesMap.baths')}</span>
                                                <span>•</span>
                                            </>
                                        )}
                                        <span>{property.sqft} m²</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const propertyId = property.id || (property as { _id?: string })._id || '';
                                            onViewProperty(propertyId);
                                        }}
                                        className={`w-full text-white px-2 py-1.5 rounded-lg font-semibold text-xs truncate ${property.status === 'sold' ? 'bg-red-600 hover:bg-red-700' : property.status === 'rented' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-green-600 hover:bg-green-700'}`}
                                    >
                                        {property.status === 'sold' ? t('profilePage.propertiesMap.viewSoldProperty') : property.status === 'rented' ? t('profilePage.propertiesMap.viewRentedProperty', 'View Rented Property') : t('profilePage.propertiesMap.viewDetails')}
                                    </button>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
        <div className="mt-3 flex items-center justify-center gap-6 text-sm flex-wrap">
            <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                <span className="text-gray-600">{t('profilePage.propertiesMap.forSale')} ({activeCount})</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                <span className="text-gray-600">{t('profilePage.propertiesMap.soldLabel')} ({soldCount})</span>
            </div>
            {rentedCount > 0 && (
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                    <span className="text-gray-600">{t('profilePage.propertiesMap.rented', 'Rented')} ({rentedCount})</span>
                </div>
            )}
        </div>
    </div>
  );
};

export default PropertiesMap;
