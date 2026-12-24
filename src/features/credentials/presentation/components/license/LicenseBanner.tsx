import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheckIcon } from '@/src/shared/icons';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { LicenseStatus } from '../../../domain/credential';
import { licenseCountryName } from '../../../domain/license';
import { useLicenseSubmission } from '../../hooks/useLicenseSubmission';
import LicenseForm from './LicenseForm';

interface Props {
  status: LicenseStatus;
  licenseNumber?: string;
  licenseCountry?: string;
  onSubmitted?: () => void;
}

const Note: React.FC<{ icon: SoftIconName; box: string; size?: string; children: React.ReactNode }> = ({ icon, box, size = 'w-10 h-10', children }) => (
  <div className={`flex items-center gap-3 p-4 border rounded-xl ${box}`}>
    <SoftIcon name={icon} className={`${size} flex-shrink-0`} />
    {children}
  </div>
);

/** The agent's licence review state: verified, pending, rejected (resubmit), or none yet (submit). */
const LicenseBanner: React.FC<Props> = ({ status, licenseNumber, licenseCountry, onSubmitted }) => {
  const { t } = useTranslation(['agents']);
  const license = useLicenseSubmission(onSubmitted);
  const canAsk = status === 'rejected' || (status === 'none' && !license.success);
  const tone = status === 'rejected' ? 'red' : 'blue';
  return (
    <div className="mb-4">
      {status === 'verified' && (
        <Note icon="check" box="bg-green-50 border-green-200">
          <div>
            <p className="text-sm font-bold text-green-800">{t('profilePage.credentials.license.verified', 'License Verified')}</p>
            <p className="text-xs text-green-600 mt-0.5">
              {licenseNumber && `#${licenseNumber}`}
              {licenseCountry && ` · ${licenseCountryName(licenseCountry)}`}
            </p>
          </div>
        </Note>
      )}
      {status === 'pending' && (
        <Note icon="clock" box="bg-amber-50 border-amber-200">
          <div>
            <p className="text-sm font-bold text-amber-800">{t('profilePage.credentials.license.pending', 'License Pending Review')}</p>
            <p className="text-xs text-amber-600 mt-0.5">
              {t('profilePage.credentials.license.pendingDesc', 'Your license is being reviewed by an admin. You will receive the verified badge once approved.')}
            </p>
            {licenseNumber && <p className="text-xs text-amber-700 font-mono mt-1">#{licenseNumber}</p>}
          </div>
        </Note>
      )}
      {canAsk && (
        <div className={`p-4 border rounded-xl ${tone === 'red' ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'}`}>
          <div className="flex items-start gap-3">
            <SoftIcon name={tone === 'red' ? 'warning' : 'shield'} className="w-10 h-10 flex-shrink-0" />
            <div className="flex-1">
              <p className={`text-sm font-bold ${tone === 'red' ? 'text-red-800' : 'text-blue-800'}`}>
                {tone === 'red' ? t('profilePage.credentials.license.rejected', 'License Rejected') : t('profilePage.credentials.license.getVerified', 'Get Verified')}
              </p>
              <p className={`text-xs mt-0.5 ${tone === 'red' ? 'text-red-600' : 'text-blue-600'}`}>
                {tone === 'red'
                  ? t('profilePage.credentials.license.rejectedDesc', 'Your license was not approved. You can resubmit with correct details.')
                  : t('profilePage.credentials.license.getVerifiedDesc', 'Submit your real estate license number to get the verified badge on your profile.')}
              </p>
              {!license.showForm && (
                <button
                  type="button"
                  onClick={license.open}
                  className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg transition-colors ${tone === 'red' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  <ShieldCheckIcon className="w-3.5 h-3.5" />
                  {tone === 'red' ? t('profilePage.credentials.license.resubmit', 'Resubmit License') : t('profilePage.credentials.license.submitLicense', 'Submit License')}
                </button>
              )}
            </div>
          </div>
          {license.showForm && <LicenseForm license={license} tone={tone} />}
        </div>
      )}
      {license.success && (status === 'none' || status === 'rejected') && (
        <Note icon="check" box="bg-green-50 border-green-200" size="w-6 h-6">
          <p className="text-sm font-medium text-green-800">
            {t('profilePage.credentials.license.submitted', 'License submitted! It will be reviewed by an admin shortly.')}
          </p>
        </Note>
      )}
    </div>
  );
};

export default LicenseBanner;
