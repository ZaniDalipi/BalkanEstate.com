import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeIcon, PencilIcon, StarIcon, TrashIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Property } from '../../hooks/usePropertyManager';
import { getPropertyImage } from '../../../domain/adminPropertyList';
import type { PropertyRowActions } from './propertyRowActions';

/** One listing in the admin table, with view, promote, edit and delete. */
const PropertyTableRow: React.FC<PropertyRowActions & { property: Property }> = ({ property, handleViewProperty, handleTogglePromoted, handleEditProperty, handleDeleteProperty, formatPrice, formatDate, getStatusBadgeColor, getPropertyTypeLabel }) => {
  const { t } = useTranslation(['admin']);
  return (
    <tr key={property._id} className="hover:bg-gray-50 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          {getPropertyImage(property) ? (
            <img
              src={getPropertyImage(property)!}
              alt={property.title}
              loading="lazy"
              decoding="async"
              className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
            />
          ) : (
            <SoftIcon name="home" className="w-14 h-14 flex-shrink-0" />
          )}
          <div className="min-w-0">
            <div className="font-medium text-gray-900 truncate max-w-[200px]" title={property.title}>
              {property.title}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                {getPropertyTypeLabel(property.propertyType)}
              </span>
              {property.isPromoted && (
                <span className="text-xs text-purple-600 bg-purple-100 px-2 py-0.5 rounded flex items-center gap-1">
                  {t('admin:ui.propertyManager.promoted', 'Promoted')}
                </span>
              )}
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="text-sm text-gray-900">{property.city}</div>
        <div className="text-xs text-gray-500">{property.country}</div>
      </td>
      <td className="px-4 py-4">
        <div className="text-sm font-semibold text-gray-900">{formatPrice(property.price)}</div>
        {property.priceType && (
          <div className="text-xs text-gray-500">{property.priceType}</div>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-col gap-1 text-xs text-gray-600">
          {(property.bedrooms || property.beds) && (
            <div className="flex items-center gap-1">
              <SoftIcon name="bed" className="w-4 h-4 flex-shrink-0" />
              {property.bedrooms || property.beds} {t('admin:ui.propertyManager.beds', 'beds')}
            </div>
          )}
          {(property.bathrooms || property.baths) && (
            <div className="flex items-center gap-1">
              <SoftIcon name="bath" className="w-4 h-4 flex-shrink-0" />
              {property.bathrooms || property.baths} {t('admin:ui.propertyManager.baths', 'baths')}
            </div>
          )}
          {(property.area || property.sqft) && (
            <div className="flex items-center gap-1">
              <SoftIcon name="area" className="w-4 h-4 flex-shrink-0" />
              {property.area || property.sqft} m²
            </div>
          )}
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="text-sm text-gray-900">{property.sellerId?.name || t('admin:ui.propertyManager.unknown', 'Unknown')}</div>
        <div className="text-xs text-gray-500 truncate max-w-[120px]" title={property.sellerId?.email}>
          {property.sellerId?.email || ''}
        </div>
        <div className="text-xs text-gray-400 capitalize mt-0.5">
          {property.sellerId?.role || ''}
        </div>
      </td>
      <td className="px-4 py-4">
        <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(property.status)}`}>
          {property.status}
        </span>
        {property.views !== undefined && (
          <div className="text-xs text-gray-500 mt-1">
            {property.views} {t('admin:ui.propertyManager.views', 'views')}
          </div>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="text-sm text-gray-900">{formatDate(property.createdAt)}</div>
        <div className="text-xs text-gray-500">{t('admin:ui.propertyManager.updated', 'Updated:')} {formatDate(property.updatedAt)}</div>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center justify-center gap-1">
          <button
            onClick={() => handleViewProperty(property)}
            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title={t('admin:ui.propertyManager.viewDetails', 'View details')}
          >
            <EyeIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleTogglePromoted(property)}
            className={`p-2 rounded-lg transition-colors ${
              property.isPromoted
                ? 'text-purple-600 bg-purple-50 hover:bg-purple-100'
                : 'text-gray-600 hover:text-purple-600 hover:bg-purple-50'
            }`}
            title={property.isPromoted ? t('admin:ui.propertyManager.removePromotion', 'Remove promotion') : t('admin:ui.propertyManager.promoteProperty', 'Promote property')}
          >
            <StarIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleEditProperty(property)}
            className="p-2 text-gray-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
            title={t('admin:ui.propertyManager.editProperty', 'Edit property')}
          >
            <PencilIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDeleteProperty(property._id, property.title)}
            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title={t('admin:ui.propertyManager.deleteProperty', 'Delete property')}
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

export default PropertyTableRow;
