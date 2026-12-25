import React from 'react';
import { useTranslation } from 'react-i18next';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import type { PropertyEditForm } from '../../hooks/usePropertyManager';

/** The edit form's title, price (read only), status, address, place and type. */
const PropertyEditBasicFields: React.FC<{
  editForm: PropertyEditForm;
  setEditForm: React.Dispatch<React.SetStateAction<PropertyEditForm>>;
}> = ({ editForm, setEditForm }) => {
  const { t } = useTranslation(['admin']);
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:table.title')}</label>
        <input
          type="text"
          value={editForm.title}
          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.priceEUR')}</label>
          <input
            type="number"
            value={editForm.price}
            disabled
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
          />
          <p className="text-xs text-gray-400 mt-1">{t('admin:properties.priceReadOnly')}</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:table.status')}</label>
          <select
            value={editForm.status}
            onChange={(e) => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="active">{t('admin:properties.status.active')}</option>
            <option value="pending">{t('admin:properties.status.pending')}</option>
            <option value="sold">{t('admin:properties.status.sold')}</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.address')}</label>
        <input
          type="text"
          value={editForm.address}
          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:userDetail.city')}</label>
          <input
            type="text"
            value={editForm.city}
            onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:userDetail.country')}</label>
          <input
            type="text"
            value={editForm.country}
            onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.propertyType')}</label>
          <select
            value={editForm.propertyType}
            onChange={(e) => setEditForm({ ...editForm, propertyType: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {PROPERTY_TYPE_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {t(`admin:properties.types.${option.value}`, option.fallback)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
};

export default PropertyEditBasicFields;
