import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  phoneOnly: boolean;
  joining: boolean;
  noLicense: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

/** Cancel and the mode's action: save the phone, join the agency, or become an agent (with or without a licence). */
const LicenseModalFooter: React.FC<Props> = ({ phoneOnly, joining, noLicense, isSubmitting, onCancel, onSubmit }) => {
  const { t } = useTranslation(['modals', 'common']);
  const busy = phoneOnly ? t('modals:agentLicense.saving', 'Saving...') : joining ? t('modals:agentLicense.joining') : t('modals:agentLicense.verifying');
  const action = phoneOnly
    ? t('modals:agentLicense.saveAndContinue', 'Save & Continue')
    : joining
      ? t('modals:agentLicense.joinAgency')
      : noLicense
        ? t('modals:agentLicense.becomeAgentWithoutLicense', 'Become Agent')
        : t('modals:agentLicense.verifyAndBecomeAgent');
  return (
    <div className="flex flex-col border-t border-gray-100 bg-white rounded-b-[2rem] sm:rounded-b-2xl flex-shrink-0">
      <div className="flex items-center gap-3 px-6 pt-3 pb-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-40"
        >
          {t('common:cancel')}
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="ml-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
        >
          {isSubmitting && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
          {isSubmitting ? busy : action}
        </button>
      </div>
      {/* Mobile drag handle at bottom for top-sheet pull-down */}
      <div className="sm:hidden flex justify-center pb-3 flex-shrink-0">
        <div className="w-8 h-1 rounded-full bg-gray-200" />
      </div>
    </div>
  );
};

export default LicenseModalFooter;
