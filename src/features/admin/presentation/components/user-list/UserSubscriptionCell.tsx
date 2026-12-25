import React from 'react';
import { useTranslation } from 'react-i18next';
import type { useUserManager } from '../../hooks/useUserManager';
import type { User } from '../../../domain/adminUser';

/** A user's plan, status, expiry and source, or "Free". */
const UserSubscriptionCell: React.FC<Pick<ReturnType<typeof useUserManager>, 'formatDate'> & { user: User }> = ({ user, formatDate }) => {
  const { t } = useTranslation(['admin']);
  return (
    <td className="px-4 py-4">
      {user.isSubscribed ? (
        <div>
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
            {user.subscriptionPlan || user.subscriptionType || t('admin:ui.userManager.active', 'Active')}
          </span>
          {user.subscriptionStatus && (
            <div className="text-xs text-gray-500 mt-1 capitalize">{user.subscriptionStatus}</div>
          )}
          {user.subscriptionExpiresAt && (
            <div className="text-xs text-gray-400 mt-1">
              {t('admin:ui.userManager.expires', 'Expires:')} {formatDate(user.subscriptionExpiresAt)}
            </div>
          )}
          {user.subscriptionSource && (
            <div className="text-xs text-gray-400 mt-0.5 capitalize">
              via {user.subscriptionSource}
            </div>
          )}
        </div>
      ) : (
        <span className="text-gray-500 text-sm">{t('admin:ui.userManager.free', 'Free')}</span>
      )}
    </td>
  );
};

export default UserSubscriptionCell;
