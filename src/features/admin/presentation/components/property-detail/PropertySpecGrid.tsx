import React from 'react';
import { useTranslation } from 'react-i18next';
import { resolveConstruction } from '@/shared/property/construction';
import type { Property } from '../../hooks/usePropertyManager';

/** The listing's facts: type, rooms, area, year (or handover year), parking, promotion, views. */
const PropertySpecGrid: React.FC<{ property: Property; getPropertyTypeLabel: (type: string) => string }> = ({ property, getPropertyTypeLabel }) => {
  const { t } = useTranslation(['admin', 'common', 'property']);
  const construction = resolveConstruction(property);
  return (
    <div>
      <h5 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wider">{t('admin:propertyManager.specifications')}</h5>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-gray-500 text-xs">{t('admin:propertyManager.type')}</div>
          <div className="font-medium text-gray-900">{getPropertyTypeLabel(property.propertyType)}</div>
        </div>
        {property.bedrooms && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-gray-500 text-xs">{t('admin:propertyManager.bedrooms')}</div>
            <div className="font-medium text-gray-900">{property.bedrooms}</div>
          </div>
        )}
        {property.bathrooms && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-gray-500 text-xs">{t('admin:properties.bathrooms')}</div>
            <div className="font-medium text-gray-900">{property.bathrooms}</div>
          </div>
        )}
        {property.area && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-gray-500 text-xs">{t('admin:properties.area')}</div>
            <div className="font-medium text-gray-900">{property.area} m²</div>
          </div>
        )}
        {property.yearBuilt && (
          <div className="bg-gray-50 rounded-lg p-3">
            {/* Same rule as the public detail page: an unfinished building
                has a handover year, not a year built. */}
            <div className="text-gray-500 text-xs">
              {construction.status === 'under-construction'
                ? t('property:features.expectedCompletion', 'Expected completion')
                : t('admin:properties.yearBuilt')}
            </div>
            <div className="font-medium text-gray-900">
              {construction.status === 'under-construction'
                ? (construction.expectedYear ?? t('property:features.underConstruction', 'Under construction'))
                : property.yearBuilt}
            </div>
          </div>
        )}
        {property.parking !== undefined && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-gray-500 text-xs">{t('admin:properties.parking')}</div>
            <div className="font-medium text-gray-900">{t('admin:properties.parkingSpots', { count: property.parking })}</div>
          </div>
        )}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-gray-500 text-xs">{t('admin:properties.promoted')}</div>
          <div className={`font-medium ${property.isPromoted ? 'text-purple-600' : 'text-gray-900'}`}>
            {property.isPromoted ? t('admin:userDetail.yes') : t('admin:userDetail.no')}
          </div>
        </div>
        {property.views !== undefined && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-gray-500 text-xs">{t('admin:properties.views')}</div>
            <div className="font-medium text-gray-900">{property.views}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertySpecGrid;
