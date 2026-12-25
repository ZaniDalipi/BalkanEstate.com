import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import type { Property, PropertyEditForm } from '../hooks/usePropertyManager';
import { getAllPropertyImages } from '../../domain/adminPropertyList';
import AdminPropertyLocationEditor from './AdminPropertyLocationEditor';
import PropertySpecGrid from './property-detail/PropertySpecGrid';
import PropertyOwnerCard from './property-detail/PropertyOwnerCard';
import PropertyEditBasicFields from './property-detail/PropertyEditBasicFields';
import PropertyEditDetailFields from './property-detail/PropertyEditDetailFields';

interface PropertyViewModalProps {
  property: Property;
  onClose: () => void;
  formatPrice: (price: number) => string;
  formatDate: (dateString: string) => string;
  getStatusBadgeColor: (status: string) => string;
  getPropertyTypeLabel: (type: string) => string;
}

/** The admin's read-only window for one listing. */
export const PropertyViewModal: React.FC<PropertyViewModalProps> = ({
  property,
  onClose,
  formatPrice,
  formatDate,
  getStatusBadgeColor,
  getPropertyTypeLabel,
}) => {
  const { t } = useTranslation(['admin', 'common', 'property']);
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{t('admin:propertyManager.propertyDetails')}</h3>
            <p className="text-sm text-gray-500">ID: {property._id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {/* Images Gallery */}
          {getAllPropertyImages(property).length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {getAllPropertyImages(property).slice(0, 8).map((imgUrl, idx) => (
                <img
                  key={idx}
                  src={imgUrl}
                  alt={`${property.title} ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-32 object-cover rounded-xl"
                />
              ))}
            </div>
          )}

          {/* Main Info */}
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="text-lg font-semibold text-gray-900">{property.title}</h4>
                <p className="text-gray-600 mt-1">{property.address}</p>
                <p className="text-gray-500 text-sm">{property.city}, {property.country}</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-600">{formatPrice(property.price)}</div>
                <span className={`inline-block mt-2 px-3 py-1 text-xs font-medium rounded-full ${getStatusBadgeColor(property.status)}`}>
                  {property.status}
                </span>
              </div>
            </div>
          </div>

          {/* Specifications */}
          <PropertySpecGrid property={property} getPropertyTypeLabel={getPropertyTypeLabel} />

          {/* Description */}
          {property.description && (
            <div>
              <h5 className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wider">{t('admin:properties.description')}</h5>
              <p className="text-gray-600 text-sm leading-relaxed">{property.description}</p>
            </div>
          )}

          {/* Owner Info */}
          <PropertyOwnerCard property={property} />

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-4 text-sm border-t border-gray-200 pt-4">
            <div>
              <span className="text-gray-500">{t('admin:properties.created')}:</span>
              <span className="ml-2 text-gray-900">{formatDate(property.createdAt)}</span>
            </div>
            <div>
              <span className="text-gray-500">{t('admin:properties.lastUpdated')}:</span>
              <span className="ml-2 text-gray-900">{formatDate(property.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PropertyEditModalProps {
  property: Property;
  editForm: PropertyEditForm;
  setEditForm: React.Dispatch<React.SetStateAction<PropertyEditForm>>;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/** The admin's edit window for one listing. */
export const PropertyEditModal: React.FC<PropertyEditModalProps> = ({
  property,
  editForm,
  setEditForm,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{t('admin:properties.edit')}</h3>
            <p className="text-sm text-gray-500">{property.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            <PropertyEditBasicFields editForm={editForm} setEditForm={setEditForm} />

            <AdminPropertyLocationEditor
              country={editForm.country}
              city={editForm.city}
              location={{ lat: editForm.lat, lng: editForm.lng, address: editForm.address }}
              // Functional update: the map's pin handlers can fire long after
              // the render they were bound in, and spreading a captured
              // editForm there would put the coordinates back where they were.
              onChange={(patch) => setEditForm((prev) => ({ ...prev, ...patch }))}
            />

            <PropertyEditDetailFields editForm={editForm} setEditForm={setEditForm} />
          </div>

          <div className="p-6 border-t border-gray-200 flex gap-3 flex-shrink-0 bg-gray-50">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-100 font-medium transition-colors"
            >
              {t('admin:confirmations.cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium transition-colors"
            >
              {t('admin:properties.saveChanges')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
