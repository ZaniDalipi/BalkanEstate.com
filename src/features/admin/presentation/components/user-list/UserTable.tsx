import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '../../../domain/adminUser';
import type { UserRowActions } from './userRowActions';
import UserRow from './UserRow';

/** The user table with its column heads, rows and the empty note. */
const UserTable: React.FC<{ users: User[]; actions: UserRowActions }> = ({ users, actions }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.user', 'User')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.contact', 'Contact')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.role', 'Role')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.verification', 'Verification')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.subscription', 'Subscription')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.joined', 'Joined')}</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin:ui.userManager.actions', 'Actions')}</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {users.map((user) => (
            <UserRow key={user._id} user={user} {...actions} />
          ))}
        </tbody>
      </table>

      {users.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          {t('admin:ui.userManager.noUsersFoundMatchingYour', 'No users found matching your filters.')}
        </div>
      )}
    </div>
  );
};

export default UserTable;
