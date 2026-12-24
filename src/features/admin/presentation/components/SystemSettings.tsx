import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowPathIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { useSystemSettings } from './settings/useSystemSettings';
import SettingsTabNav from './settings/SettingsTabNav';
import SettingsPasswordDialog from './settings/SettingsPasswordDialog';
import GeneralSettingsTab from './settings/GeneralSettingsTab';
import EmailSettingsTab from './settings/EmailSettingsTab';
import SecuritySettingsTab from './settings/SecuritySettingsTab';
import NotificationSettingsTab from './settings/NotificationSettingsTab';
import PricingSettingsTab from './settings/PricingSettingsTab';

const TABS: Record<string, typeof GeneralSettingsTab> = {
  general: GeneralSettingsTab,
  email: EmailSettingsTab,
  security: SecuritySettingsTab,
  notifications: NotificationSettingsTab,
  pricing: PricingSettingsTab,
};

const SystemSettings: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const [activeTab, setActiveTab] = useState('general');
  const s = useSystemSettings();
  const ActiveTab = TABS[activeTab];

  if (s.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-3">
          <ArrowPathIcon className="w-6 h-6 text-blue-600 animate-spin" />
          <span className="text-gray-600">{t('admin:settings.loading')}</span>
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('admin:settings.title')}</h2>
        <p className="text-gray-500">{t('admin:settings.subtitle')}</p>
      </div>

      {/* Settings Content */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="flex flex-col md:flex-row">
          <SettingsTabNav activeTab={activeTab} setActiveTab={setActiveTab} />

          {/* Content */}
          <div className="flex-1 p-6">
            {s.saveMessage && (
              <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
                s.saveMessage.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                <SoftIcon name={s.saveMessage.type === 'success' ? 'check' : 'warning'} className="w-6 h-6 flex-shrink-0" />
                {s.saveMessage.text}
              </div>
            )}

            {ActiveTab && <ActiveTab settings={s.settings} handleInputChange={s.handleInputChange} />}

            {/* Save Button */}
            <div className="mt-8 pt-6 border-t border-gray-200 flex justify-end gap-4">
              <button
                onClick={() => s.requestPasswordConfirmation('reset')}
                className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                {t('admin:settings.reset')}
              </button>
              <button
                onClick={() => s.requestPasswordConfirmation('save')}
                disabled={s.isSaving}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {s.isSaving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    {t('admin:settings.saving')}
                  </>
                ) : (
                  t('admin:settings.saveChanges')
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      {s.showPasswordModal && (
        <SettingsPasswordDialog
          password={s.password}
          passwordError={s.passwordError}
          onPasswordChange={s.changePassword}
          onConfirm={s.verifyPasswordAndExecute}
          onCancel={s.cancelPasswordConfirmation}
        />
      )}
    </div>
  );
};

export default SystemSettings;
