import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { RoleSelect } from '../roles/RoleSelect';
import type { User, UserEditForm } from '../../hooks/useUserManager';

/** The edit form: name, contact, place, role and, for agents, the licence. */
const UserEditFields: React.FC<{ editingUser: User; editForm: UserEditForm; setEditForm: (form: UserEditForm) => void }> = ({ editingUser, editForm, setEditForm }) => {
  const { t } = useTranslation('admin');
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('userDetail.name')}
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
          {t('userDetail.email')}
        </label>
        <input
          type="email"
          value={editForm.email}
          disabled
          className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed"
        />
        <p className="text-xs text-gray-400 mt-1">{t('userDetail.emailReadOnly')}</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('userDetail.phone')}
        </label>
        <PhoneInput
          value={editForm.phone || ''}
          onChange={(v) => setEditForm({ ...editForm, phone: v })}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('userDetail.city')}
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
            {t('userDetail.country')}
          </label>
          <input
            type="text"
            value={editForm.country}
            onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
      </div>

      <RoleSelect
        targetId={editingUser._id}
        targetRole={editingUser.role}
        value={editForm.role}
        onChange={(role) => setEditForm({ ...editForm, role })}
      />

      {(editForm.role === 'agent' || editingUser.role === 'agent') && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('userDetail.licenseNumber')}
            </label>
            <input
              type="text"
              value={editForm.licenseNumber}
              onChange={(e) => setEditForm({ ...editForm, licenseNumber: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="licenseVerified"
              checked={editForm.licenseVerified}
              onChange={(e) => setEditForm({ ...editForm, licenseVerified: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded"
            />
            <label htmlFor="licenseVerified" className="ml-2 text-sm text-gray-700">
              {t('userDetail.licenseVerified')}
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('userDetail.agencyName')}
            </label>
            <input
              type="text"
              value={editForm.agencyName}
              onChange={(e) => setEditForm({ ...editForm, agencyName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>
        </>
      )}
    </>
  );
};

export default UserEditFields;
