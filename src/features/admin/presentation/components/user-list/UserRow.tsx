import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon, TrashIcon, EyeIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { User } from '../../../domain/adminUser';
import type { UserRowActions } from './userRowActions';
import UserVerificationCell from './UserVerificationCell';
import UserSubscriptionCell from './UserSubscriptionCell';

/** One user: avatar and agency, contact, role, verification, plan, joined date and actions. */
const UserRow: React.FC<UserRowActions & { user: User }> = ({ user, handleToggleEmailVerification, handleToggleLicenseVerification, formatDate, formatDateTime, getRoleBadgeColor, handleViewUser, handleEditUser, handleDeleteUser }) => {
  const { t } = useTranslation(['admin']);
  return (
    <tr className={`hover:bg-gray-50 ${!user.isEmailVerified ? 'bg-yellow-50' : ''}`}>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full overflow-hidden mr-3 flex-shrink-0 bg-blue-50">
            <UserAvatar
              src={user.avatarUrl}
              alt={user.name}
              gender={user.gender}
              seed={user._id || user.name}
              avatarOptions={user.avatarOptions}
              width={80}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="font-medium text-gray-900">{user.name}</div>
            {user.agencyName && (
              <div className="text-xs text-gray-500">{user.agencyName}</div>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-1 text-sm text-gray-900">
          <SoftIcon name="envelope" className="w-5 h-5 flex-shrink-0" />
          {user.email}
        </div>
        {user.phone && (
          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
            <SoftIcon name="phone" className="w-4 h-4 flex-shrink-0" />
            {user.phone}
          </div>
        )}
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleBadgeColor(user.role)}`}>
          {user.role.replace('_', ' ')}
        </span>
      </td>
      <UserVerificationCell user={user} handleToggleEmailVerification={handleToggleEmailVerification} handleToggleLicenseVerification={handleToggleLicenseVerification} />
      <UserSubscriptionCell user={user} formatDate={formatDate} />
      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
        {formatDateTime(user.createdAt)}
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
        <div className="flex gap-1">
          <button
            onClick={() => handleViewUser(user)}
            className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
            title={t('admin:ui.userManager.viewDetails', 'View details')}
          >
            <EyeIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleEditUser(user)}
            className="p-1 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded"
            title={t('admin:ui.userManager.editUser', 'Edit user')}
          >
            <PencilIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleDeleteUser(user._id, user.name)}
            className="p-1 text-red-600 hover:text-red-900 hover:bg-red-50 rounded"
            title={t('admin:ui.userManager.deleteUser', 'Delete user')}
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </td>
    </tr>
  );
};

export default UserRow;
