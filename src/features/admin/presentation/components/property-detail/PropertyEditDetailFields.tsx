import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyEditForm } from '../../hooks/usePropertyManager';

/** The edit form's rooms, area, year, description and promotion. */
const PropertyEditDetailFields: React.FC<{
  editForm: PropertyEditForm;
  setEditForm: React.Dispatch<React.SetStateAction<PropertyEditForm>>;
}> = ({ editForm, setEditForm }) => {
  const { t } = useTranslation(['admin']);
  return (
    <>
      <div className="grid grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.bedrooms')}</label>
          <input
            type="number"
            min="0"
            value={editForm.beds}
            onChange={(e) => setEditForm({ ...editForm, beds: Number(e.target.value) })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.bathrooms')}</label>
          <input
            type="number"
            min="0"
            value={editForm.baths}
            onChange={(e) => setEditForm({ ...editForm, baths: Number(e.target.value) })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.areaM2')}</label>
          <input
            type="number"
            min="0"
            value={editForm.sqft}
            onChange={(e) => setEditForm({ ...editForm, sqft: Number(e.target.value) })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.yearBuilt')}</label>
          <input
            type="number"
            min="1800"
            max={new Date().getFullYear() + 5}
            value={editForm.yearBuilt}
            onChange={(e) => setEditForm({ ...editForm, yearBuilt: Number(e.target.value) })}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:properties.description')}</label>
        <textarea
          value={editForm.description}
          onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={3}
          placeholder={t('admin:ui.propertyManagerDetail.propertyDescription', 'Property description...')}
        />
      </div>

      <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl">
        <input
          type="checkbox"
          id="isPromoted"
          checked={editForm.isPromoted}
          onChange={(e) => setEditForm({ ...editForm, isPromoted: e.target.checked })}
          className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
        />
        <div>
          <label htmlFor="isPromoted" className="text-sm font-medium text-gray-900">
            {t('admin:properties.promoteProperty')}
          </label>
          <p className="text-xs text-gray-500">{t('admin:properties.promotePropertyDesc')}</p>
        </div>
      </div>
    </>
  );
};

export default PropertyEditDetailFields;
