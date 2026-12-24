import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';
import { useLicenseSubmission } from '@/src/features/credentials';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import LicenseForm from './LicenseForm';

const TONE = {
  green: 'bg-green-50/80 border-green-200/50',
  amber: 'bg-amber-50/80 border-amber-200/50',
} as const;

const Note: React.FC<{ icon: SoftIconName; tone: keyof typeof TONE; children: React.ReactNode }> = ({ icon, tone, children }) => (
  <div className={`flex items-center gap-3 p-4 backdrop-blur-sm border rounded-xl ${TONE[tone]}`}>
    <SoftIcon name={icon} className="w-6 h-6 flex-shrink-0" />
    {children}
  </div>
);

interface Props {
  formData: User;
  setFormData: React.Dispatch<React.SetStateAction<User>>;
}

/** The agent's licence: verified, pending review, just sent, or none yet (with the form to send one). */
const LicenseStatus: React.FC<Props> = ({ formData, setFormData }) => {
  const { t } = useTranslation(['account']);
  const { dispatch } = useAppContext();
  const license = useLicenseSubmission(({ licenseNumber }) => {
    setFormData(prev => ({ ...prev, licenseNumber, licenseVerified: false }));
    dispatch({ type: 'UPDATE_USER', payload: { ...formData, licenseNumber, licenseVerified: false } });
  });
  const cancel = () => { license.cancel(); license.changeNumber(''); license.changeCountry(''); };

  if (formData.licenseNumber && formData.licenseVerified) {
    return (
      <Note icon="check" tone="green">
        <div className="flex-1">
          <p className="text-sm font-semibold text-green-800">{t('agent.licenseVerified', 'License Verified')}</p>
          <p className="text-xs text-green-600 font-mono mt-0.5">{formData.licenseNumber}</p>
        </div>
      </Note>
    );
  }
  if (formData.licenseNumber) {
    return (
      <Note icon="clock" tone="amber">
        <div>
          <p className="text-sm font-semibold text-amber-800">{t('agent.licensePending', 'License Pending Review')}</p>
          <p className="text-xs text-amber-600 font-mono mt-0.5">{formData.licenseNumber}</p>
          <p className="text-xs text-amber-500 mt-0.5">
            {t('agent.licensePendingDesc', 'Your license is being reviewed by an admin. It will not appear on your public profile until approved.')}
          </p>
        </div>
      </Note>
    );
  }
  if (license.success) {
    return (
      <Note icon="shield" tone="green">
        <div>
          <p className="text-sm font-semibold text-green-800">{t('agent.licenseSubmitted', 'License Submitted')}</p>
          <p className="text-xs text-green-600 mt-0.5">
            {t('agent.licenseSubmittedDesc', 'Your license is pending admin verification. You will be notified once reviewed.')}
          </p>
        </div>
      </Note>
    );
  }
  if (license.showForm) return <LicenseForm license={license} onCancel={cancel} />;
  return (
    <div className="flex items-center justify-between p-4 bg-blue-50/80 backdrop-blur-sm border border-blue-200/50 rounded-xl">
      <div className="flex items-center gap-3">
        <SoftIcon name="shield" className="w-10 h-10 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-blue-800">{t('agent.noLicenseYet', 'No License on File')}</p>
          <p className="text-xs text-blue-600 mt-0.5">{t('agent.addLicenseHint', 'Submit your license to get verified and stand out to clients.')}</p>
        </div>
      </div>
      <button type="button" onClick={license.open} className="ml-4 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-sm">
        {t('agent.addLicense', 'Add License')}
      </button>
    </div>
  );
};

export default LicenseStatus;
