import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, XCircleIcon, ShieldCheckIcon } from '@/src/shared/icons';
import type { useUserManager } from '../../hooks/useUserManager';
import type { User } from '../../../domain/adminUser';

/** The email (and, for agents, licence) verification toggles of one user. */
const UserVerificationCell: React.FC<Pick<ReturnType<typeof useUserManager>, 'handleToggleEmailVerification' | 'handleToggleLicenseVerification'> & { user: User }> = ({ user, handleToggleEmailVerification, handleToggleLicenseVerification }) => {
  const { t } = useTranslation(['admin']);
  return (
    <td className="px-4 py-4">
      <div className="space-y-1">
        <button
          onClick={() => handleToggleEmailVerification(user._id, user.isEmailVerified || false)}
          className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${
            user.isEmailVerified
              ? 'bg-green-100 text-green-800 hover:bg-green-200'
              : 'bg-red-100 text-red-800 hover:bg-red-200'
          }`}
          title={`Click to ${user.isEmailVerified ? 'unverify' : 'verify'} email`}
        >
          {user.isEmailVerified ? (
            <CheckIcon className="w-3 h-3" />
          ) : (
            <XCircleIcon className="w-3 h-3" />
          )}
          Email {user.isEmailVerified ? t('admin:ui.userManager.verified', 'Verified') : t('admin:ui.userManager.notVerified', 'Not Verified')}
        </button>

        {user.role === 'agent' && (
          <button
            onClick={() => handleToggleLicenseVerification(user._id, user.licenseVerified || false)}
            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${
              user.licenseVerified
                ? 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
            }`}
            title={`Click to ${user.licenseVerified ? 'unverify' : 'verify'} license`}
          >
            <ShieldCheckIcon className="w-3 h-3" />
            {t('admin:ui.userManager.license', 'License')} {user.licenseVerified ? t('admin:ui.userManager.verified', 'Verified') : t('admin:ui.userManager.pending', 'Pending')}
          </button>
        )}
      </div>
    </td>
  );
};

export default UserVerificationCell;
