import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, XCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { approveLicense, rejectLicense } from '../../../data/licenseAdminApi';
import type { User } from '../../hooks/useUserManager';

/** The user's email and licence status, with approve and reject for a pending licence. */
const UserVerificationSection: React.FC<{ viewingUser: User; setIsDetailModalOpen: (open: boolean) => void }> = ({ viewingUser, setIsDetailModalOpen }) => {
  const { t } = useTranslation('admin');
  return (
    <div className="bg-blue-50 rounded-lg p-4">
      <h5 className="font-semibold text-gray-700 mb-3">{t('userDetail.verificationStatus')}</h5>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center gap-2">
          {viewingUser.isEmailVerified ? (
            <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
              <CheckIcon className="w-3 h-3" /> {t('userDetail.emailVerified')}
            </span>
          ) : (
            <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
              <XCircleIcon className="w-3 h-3" /> {t('userDetail.emailNotVerified')}
            </span>
          )}
        </div>
        {viewingUser.role === 'agent' && (
          <div className="flex items-center gap-2">
            {viewingUser.licenseVerified ? (
              <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" /> {t('userDetail.licenseVerified')}
              </span>
            ) : viewingUser.licenseStatus === 'pending' ? (
              <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-800">
                <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" /> {t('userDetail.licensePending', 'License Pending')}
              </span>
            ) : viewingUser.licenseStatus === 'rejected' ? (
              <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" /> {t('userDetail.licenseRejected', 'License Rejected')}
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-600">
                <SoftIcon name="shield" className="w-4 h-4 flex-shrink-0" /> {t('userDetail.noLicense', 'No License')}
              </span>
            )}
          </div>
        )}
      </div>
      {viewingUser.role === 'agent' && viewingUser.licenseNumber && (
        <div className="mt-3">
          <label className="text-xs text-gray-500">{t('userDetail.licenseNumber')}</label>
          <p className="font-medium">{viewingUser.licenseNumber}</p>
          {viewingUser.licenseCountry && (
            <p className="text-xs text-gray-400 mt-0.5">{t('userDetail.licenseCountry', 'Country')}: {viewingUser.licenseCountry}</p>
          )}
        </div>
      )}
      {viewingUser.role === 'agent' && viewingUser.licenseStatus === 'pending' && viewingUser.licenseNumber && (
        <div className="mt-3 flex gap-2">
          <button
            onClick={async () => {
              try {
                await approveLicense(viewingUser._id);
                viewingUser.licenseVerified = true;
                viewingUser.licenseStatus = 'verified';
                setIsDetailModalOpen(false);
                setTimeout(() => setIsDetailModalOpen(true), 100);
              } catch { /* the list refreshes on its own */ }
            }}
            className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
          >
            {t('userDetail.approveLicense', 'Approve License')}
          </button>
          <button
            onClick={async () => {
              try {
                await rejectLicense(viewingUser._id);
                viewingUser.licenseVerified = false;
                viewingUser.licenseStatus = 'rejected';
                setIsDetailModalOpen(false);
                setTimeout(() => setIsDetailModalOpen(true), 100);
              } catch { /* the list refreshes on its own */ }
            }}
            className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
          >
            {t('userDetail.rejectLicense', 'Reject License')}
          </button>
        </div>
      )}
    </div>
  );
};

export default UserVerificationSection;
