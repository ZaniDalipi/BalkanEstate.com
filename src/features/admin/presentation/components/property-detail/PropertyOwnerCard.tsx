import React from 'react';
import { useTranslation } from 'react-i18next';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { Property } from '../../hooks/usePropertyManager';

/** Who listed the property: avatar, name, email and role. */
const PropertyOwnerCard: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['admin', 'common', 'property']);
  return (
    <div>
      <h5 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wider">{t('admin:properties.owner')}</h5>
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-blue-50">
            <UserAvatar
              src={property.sellerId?.avatarUrl}
              alt={property.sellerId?.name || ''}
              gender={property.sellerId?.gender}
              seed={property.sellerId?._id || property.sellerId?.name}
              avatarOptions={property.sellerId?.avatarOptions}
              width={96}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="font-medium text-gray-900">{property.sellerId?.name || t('admin:properties.unknown')}</div>
            <div className="text-sm text-gray-500">{property.sellerId?.email || ''}</div>
            <div className="text-xs text-gray-400 capitalize mt-0.5">
              {property.sellerId?.role || 'N/A'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyOwnerCard;
