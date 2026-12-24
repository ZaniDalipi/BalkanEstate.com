import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { User } from '../../hooks/useUserManager';
import SubscriptionPanel from './SubscriptionPanel';
import UserVerificationSection from './UserVerificationSection';

export interface UserViewModalProps {
  viewingUser: User;
  setIsDetailModalOpen: (open: boolean) => void;
  handleEditUser: (user: User) => void;
  formatDateTime: (dateString: string) => string;
  getRoleBadgeColor: (role: string) => string;
  onUserUpdated?: () => void;
}

/** The admin's read-only window for one user. */
const UserViewModal: React.FC<UserViewModalProps> = ({
  viewingUser, setIsDetailModalOpen, handleEditUser, formatDateTime, getRoleBadgeColor, onUserUpdated,
}) => {
  const { t } = useTranslation('admin');
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <h3 className="text-xl font-bold">{t('userDetail.title')}</h3>
          <button onClick={() => setIsDetailModalOpen(false)}>
            <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-700" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* User Header */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden flex-shrink-0 bg-blue-50">
              <UserAvatar
                src={viewingUser.avatarUrl}
                alt={viewingUser.name}
                gender={viewingUser.gender}
                seed={viewingUser._id || viewingUser.name}
                avatarOptions={viewingUser.avatarOptions}
                width={160}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h4 className="text-xl font-bold text-gray-900">{viewingUser.name}</h4>
              <p className="text-gray-600">{viewingUser.email}</p>
              <span className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${getRoleBadgeColor(viewingUser.role)}`}>
                {viewingUser.role.replace('_', ' ')}
              </span>
            </div>
          </div>

          {/* Contact Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h5 className="font-semibold text-gray-700 mb-3">{t('userDetail.contactInfo')}</h5>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">{t('userDetail.email')}</label>
                <p className="font-medium">{viewingUser.email}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">{t('userDetail.phone')}</label>
                <p className="font-medium">{viewingUser.phone || t('userDetail.notProvided')}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">{t('userDetail.city')}</label>
                <p className="font-medium">{viewingUser.city || t('userDetail.notProvided')}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">{t('userDetail.country')}</label>
                <p className="font-medium">{viewingUser.country || t('userDetail.notProvided')}</p>
              </div>
            </div>
          </div>

              <UserVerificationSection viewingUser={viewingUser} setIsDetailModalOpen={setIsDetailModalOpen} />

          {/* Subscription Info */}
          <SubscriptionPanel viewingUser={viewingUser} onUpdate={onUserUpdated} />

          {/* Agency Info */}
          {viewingUser.agencyName && (
            <div className="bg-purple-50 rounded-lg p-4">
              <h5 className="font-semibold text-gray-700 mb-3">{t('userDetail.agency')}</h5>
              <p className="font-medium">{viewingUser.agencyName}</p>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <label className="text-xs text-gray-500">{t('userDetail.joined')}</label>
              <p>{formatDateTime(viewingUser.createdAt)}</p>
            </div>
            {viewingUser.lastLogin && (
              <div>
                <label className="text-xs text-gray-500">{t('userDetail.lastLogin')}</label>
                <p>{formatDateTime(viewingUser.lastLogin)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-gray-200 flex gap-3 flex-shrink-0">
          <button
            onClick={() => {
              setIsDetailModalOpen(false);
              handleEditUser(viewingUser);
            }}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            {t('userDetail.editUser')}
          </button>
          <button
            onClick={() => setIsDetailModalOpen(false)}
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
          >
            {t('userDetail.close')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserViewModal;
