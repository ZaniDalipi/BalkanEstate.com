import React from 'react';
import { useTranslation } from 'react-i18next';
import { EMAIL_TEMPLATE_VARIABLES } from '../../../domain/siteSettingsFields';

/** The `{{variables}}` email templates can use, filled from these settings. */
const EmailVariablesInfo: React.FC = () => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-6">
      <h3 className="text-sm font-semibold text-gray-800 mb-2">{t('admin:siteSettings.emailVars.title')}</h3>
      <p className="text-sm text-gray-500 mb-3">
        {t('admin:siteSettings.emailVars.description')}
      </p>
      <div className="flex flex-wrap gap-2">
        {EMAIL_TEMPLATE_VARIABLES.map(v => (
          <code key={v} className="px-2.5 py-1 bg-white border border-gray-200 rounded-md text-xs text-blue-700 font-mono shadow-sm">
            {`{{${v}}}`}
          </code>
        ))}
      </div>
    </div>
  );
};

export default EmailVariablesInfo;
