import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { AgencyEditForm } from '../../hooks/useAgencyManager';

/** The agency edit form: name, description, contact and address fields. */
const AgencyEditBasicFields: React.FC<{ editForm: AgencyEditForm; setEditForm: React.Dispatch<React.SetStateAction<AgencyEditForm>> }> = ({ editForm, setEditForm }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:agencyManager.agencyName')}
        </label>
        <input
          type="text"
          value={editForm.name}
          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:agencyManager.description')}
        </label>
        <textarea
          value={editForm.description}
          onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:agencyManager.email')}
          </label>
          <input
            type="email"
            value={editForm.email}
            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:agencyManager.phone')}
          </label>
          <PhoneInput
            value={editForm.phone || ''}
            onChange={(v) => setEditForm({ ...editForm, phone: v })}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:agencyManager.website')}
        </label>
        <input
          type="url"
          value={editForm.website}
          onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          placeholder="https://example.com"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:agencyManager.address')}
        </label>
        <input
          type="text"
          value={editForm.address}
          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:agencyManager.city')}
          </label>
          <input
            type="text"
            value={editForm.city}
            onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:agencyManager.country')}
          </label>
          <input
            type="text"
            value={editForm.country}
            onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:agencyManager.zipCode')}
          </label>
          <input
            type="text"
            value={editForm.zipCode}
            onChange={(e) => setEditForm({ ...editForm, zipCode: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
      </div>
    </>
  );
};

export default AgencyEditBasicFields;
