import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import type { User, UserEditForm } from '../../hooks/useUserManager';
import SubscriptionEditPanel from './SubscriptionEditPanel';
import UserEditFields from './UserEditFields';

export interface UserEditModalProps {
  editingUser: User;
  setIsEditModalOpen: (open: boolean) => void;
  editForm: UserEditForm;
  setEditForm: (form: UserEditForm) => void;
  handleUpdateUser: (e: React.FormEvent) => void;
  editError?: string | null;
}

/** The admin's edit window for one user. */
const UserEditModal: React.FC<UserEditModalProps> = ({ editingUser, setIsEditModalOpen, editForm, setEditForm, handleUpdateUser, editError }) => {
  const { t } = useTranslation('admin');
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <h3 className="text-xl font-bold">{t('userDetail.editTitle')}</h3>
          <button onClick={() => setIsEditModalOpen(false)}>
            <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-700" />
          </button>
        </div>

        <form onSubmit={handleUpdateUser} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <UserEditFields editingUser={editingUser} editForm={editForm} setEditForm={setEditForm} />

          <div className="border-t border-gray-200 pt-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">{t('userDetail.accountStatus')}</h4>
            <div className="space-y-3">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isEmailVerified"
                  checked={editForm.isEmailVerified}
                  onChange={(e) => setEditForm({ ...editForm, isEmailVerified: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded"
                />
                <label htmlFor="isEmailVerified" className="ml-2 text-sm text-gray-700">
                  {t('userDetail.emailVerified')}
                </label>
              </div>
            </div>
          </div>

          {/* Subscription Management */}
          <SubscriptionEditPanel editingUser={editingUser} />

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-xs text-yellow-800">
              <strong>{t('userDetail.noteLabel')}</strong> {t('userDetail.roleChangeNote')}
            </p>
          </div>
          </div>

          {editError && (
            <p role="alert" className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {editError}
            </p>
          )}

          <div className="p-6 border-t border-gray-200 flex gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              {t('userDetail.cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              {t('userDetail.saveChanges')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserEditModal;
