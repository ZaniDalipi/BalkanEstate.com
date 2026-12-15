import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgentLicenseForm } from '../../hooks/useAgentLicenseForm';

/** "I don't have a licence yet": becoming an agent without one. */
const NoLicenseToggle: React.FC<{ form: AgentLicenseForm }> = ({ form }) => {
  const { t } = useTranslation(['modals']);
  return (
    <label className="flex items-center gap-3 px-3.5 py-3 bg-blue-50 border border-blue-100 rounded-xl cursor-pointer hover:bg-blue-100/60 transition-colors select-none">
      <input
        type="checkbox"
        checked={form.input.noLicense}
        onChange={(e) => form.setNoLicense(e.target.checked)}
        disabled={form.isSubmitting}
        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500/20 flex-shrink-0"
      />
      <div>
        <span className="text-sm font-medium text-blue-700">{t('modals:agentLicense.noLicenseCheckbox', "I don't have a license yet")}</span>
        <p className="text-xs text-blue-500 mt-0.5">{t('modals:agentLicense.noLicenseHint', 'You can add your license later from your profile settings')}</p>
      </div>
    </label>
  );
};

export default NoLicenseToggle;
