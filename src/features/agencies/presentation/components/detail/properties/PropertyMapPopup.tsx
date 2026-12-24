import React from 'react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { formatPrice } from '@/src/shared/utils/currency';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { AgencyProperty } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

/** A listing's popup on the agency's map: photo, address, price and size; opens the listing. */
const PropertyMapPopup: React.FC<{ property: AgencyProperty }> = ({ property }) => {
  const t = useAgencyT();
  const sold = property.status === 'sold';
  const open = () => {
    const id = property.id || property._id || '';
    navigate(paths.property(id), { state: { property: { ...property, id } } });
  };
  return (
    <div className="w-[220px] cursor-pointer" onClick={open}>
      {property.imageUrl && (
        <div className="w-full h-[130px] rounded-lg overflow-hidden mb-2">
          <img
            src={optimizeImageUrl(property.imageUrl, { width: 480 }) || property.imageUrl}
            alt={`Property for sale in ${property.city}, ${property.country} - ${property.address}`}
            className="w-full h-full object-cover" loading="lazy"
          />
        </div>
      )}
      <p className="font-semibold text-sm mb-1 text-slate-900 line-clamp-2">{property.address}</p>
      <p className="text-xs text-slate-500 mb-2">{property.city}, {property.country}</p>
      <p className="font-bold text-emerald-600 mb-2">{formatPrice(property.price, property.country)}</p>
      <div className="flex gap-2 text-xs text-slate-600 mb-3">
        {property.propertyType !== 'land' && (
          <>
            <span>{property.beds} {t('agencyDetails:properties.beds', 'beds')}</span>
            <span>•</span>
            <span>{property.baths} {t('agencyDetails:properties.baths', 'baths')}</span>
            <span>•</span>
          </>
        )}
        <span>{property.sqft} m²</span>
      </div>
      <button type="button" className={`w-full text-white px-3 py-2 rounded-lg font-semibold text-sm ${sold ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
        {t('agencyDetails:properties.viewDetails', 'View Details')}
      </button>
    </div>
  );
};

export default PropertyMapPopup;
