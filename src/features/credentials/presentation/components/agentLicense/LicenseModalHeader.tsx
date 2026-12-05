import React from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, Phone, ShieldCheck, X } from 'lucide-react';

interface Props {
  titleId: string;
  phoneOnly: boolean;
  joining: boolean;
  isSubmitting: boolean;
  onClose: () => void;
}

/** The dialog's icon, title and line of explanation for its mode (phone only, joining an agency, becoming an agent), and close. */
const LicenseModalHeader: React.FC<Props> = ({ titleId, phoneOnly, joining, isSubmitting, onClose }) => {
  const { t } = useTranslation(['modals', 'common']);
  const Icon = phoneOnly ? Phone : joining ? Building2 : ShieldCheck;
  const mode = phoneOnly ? 'phone' : joining ? 'join' : 'new';
  const title = {
    phone: t('modals:agentLicense.phoneOnlyTitle', 'Add Your Phone Number'),
    join: t('modals:agentLicense.joinAgencyTitle'),
    new: t('modals:agentLicense.title'),
  }[mode];
  const description = {
    phone: t('modals:agentLicense.phoneOnlyDescription', 'A phone number is needed for contact and to create property listings'),
    join: t('modals:agentLicense.joinAgencyDescription'),
    new: t('modals:agentLicense.newAgentDescription'),
  }[mode];
  return (
    <div className="relative flex items-center gap-4 px-6 pt-5 pb-5 sm:pt-6 flex-shrink-0 border-b border-gray-100" style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${phoneOnly ? 'bg-emerald-600' : 'bg-blue-600'}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <h2 id={titleId} className="text-base font-bold text-gray-900 leading-snug">{title}</h2>
        <p className="text-xs text-gray-400 mt-0.5 truncate">{description}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={isSubmitting}
        className="w-11 h-11 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-40 flex-shrink-0"
        aria-label={t('common:close')}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export default LicenseModalHeader;
