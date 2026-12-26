import React from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { Property } from '@/types';
import { formatPrice } from '@/utils/currency';

const pinIcon = (colour: string) => L.icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${colour}.png`,
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

/** Made once: every pin of a colour shares its icon. */
const ON_MARKET = { icon: pinIcon('green'), button: 'bg-emerald-600 hover:bg-emerald-700' };
const LOOK: Partial<Record<Property['status'], typeof ON_MARKET>> = {
  sold: { icon: pinIcon('red'), button: 'bg-red-600 hover:bg-red-700' },
  rented: { icon: pinIcon('orange'), button: 'bg-orange-600 hover:bg-orange-700' },
};

/** One listing on the agency's map; its popup leads to the listing. */
const ListingPin: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation('agencyDetails');
  const { icon, button } = LOOK[property.status] ?? ON_MARKET;

  return (
    <Marker position={[property.lat, property.lng]} icon={icon}>
      <Popup>
        <div className="w-[220px]">
          {property.imageUrl && (
            <img
              src={optimizeImageUrl(property.imageUrl, { width: 480 }) || property.imageUrl}
              alt=""
              className="w-full h-[130px] rounded-lg object-cover mb-2"
              loading="lazy"
            />
          )}
          <p className="font-semibold text-sm mb-1 text-slate-900 line-clamp-2">{property.address}</p>
          <p className="text-xs text-slate-500 mb-2">{property.city}, {property.country}</p>
          <p className="font-bold text-emerald-600 mb-2">{formatPrice(property.price, property.country)}</p>
          <p className="text-xs text-slate-600 mb-3">
            {property.propertyType !== 'land' &&
              `${property.beds} ${t('properties.beds', 'beds')} • ${property.baths} ${t('properties.baths', 'baths')} • `}
            {property.sqft} m²
          </p>
          <button
            type="button"
            onClick={() => navigate(paths.property(property.id), { state: { property } })}
            className={`w-full min-h-11 text-white px-3 py-2 rounded-lg font-semibold text-sm ${button}`}
          >
            {t('properties.viewDetails', 'View Details')}
          </button>
        </div>
      </Popup>
    </Marker>
  );
};

export default ListingPin;
