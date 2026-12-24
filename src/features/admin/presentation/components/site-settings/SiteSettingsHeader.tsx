import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowPathIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';

/** The title, the reset and save buttons, and the last save/reset/upload message. */
const SiteSettingsHeader: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { handleReset, handleSave, isResetting, isSaving, isDirty, saveMessage } = useSiteSettingsFormContext();
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('admin:siteSettings.title')}</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {t('admin:siteSettings.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            disabled={isResetting}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <ArrowPathIcon className="w-4 h-4 inline mr-1.5" />
            {t('admin:siteSettings.resetToDefaults')}
          </button>
          <button
            onClick={handleSave}
            disabled={!isDirty || isSaving}
            className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isSaving ? t('admin:siteSettings.saving') : t('admin:siteSettings.saveChanges')}
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium ${
          saveMessage.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <SoftIcon name={saveMessage.type === 'success' ? 'check' : 'warning'} className="w-6 h-6 flex-shrink-0" />
          {saveMessage.text}
        </div>
      )}
    </>
  );
};

export default SiteSettingsHeader;
