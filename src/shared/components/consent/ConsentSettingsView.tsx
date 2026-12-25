import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CookiePreferences } from '../../utils/cookieConsent';
import { CategoryToggle } from './CategoryToggle';

interface ConsentSettingsViewProps {
  preferences: CookiePreferences;
  setPreferences: React.Dispatch<React.SetStateAction<CookiePreferences>>;
  onDismiss: () => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onSave: () => void;
}

/** Settings view — compact: essential always on, a switch per other category, and the three ways out. */
export const ConsentSettingsView: React.FC<ConsentSettingsViewProps> = ({ preferences, setPreferences, onDismiss, onAcceptAll, onRejectAll, onSave }) => {
  const { t } = useTranslation(['common']);
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900 text-sm">
          {t('common:cookies.settingsTitle', 'Cookie Settings')}
        </h3>
        <button
          onClick={onDismiss}
          className="text-gray-400 hover:text-gray-700"
          aria-label={t('common:cookies.close', 'Close without accepting — only essential cookies will be used')}
          title={t('common:cookies.close', 'Close without accepting — only essential cookies will be used')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="divide-y divide-gray-100 border-y border-gray-100">
        {/* Essential Cookies - Always on */}
        <div className="flex items-center justify-between gap-3 py-2">
          <span className="text-xs font-medium text-gray-900">
            {t('common:cookies.essential', 'Essential')}
          </span>
          <span className="text-[10px] text-green-700 font-medium bg-green-100 px-1.5 py-0.5 rounded">
            {t('common:cookies.alwaysOn', 'Always on')}
          </span>
        </div>

        {/* Functional Cookies */}
        <CategoryToggle
          label={t('common:cookies.functional', 'Functional')}
          checked={preferences.functional}
          onChange={(checked) => setPreferences(p => ({ ...p, functional: checked }))}
        />

        {/* Analytics Cookies */}
        <CategoryToggle
          label={t('common:cookies.analytics', 'Analytics')}
          checked={preferences.analytics}
          onChange={(checked) => setPreferences(p => ({ ...p, analytics: checked }))}
        />

        {/* Marketing Cookies */}
        <CategoryToggle
          label={t('common:cookies.marketing', 'Marketing')}
          checked={preferences.marketing}
          onChange={(checked) => setPreferences(p => ({ ...p, marketing: checked }))}
        />
      </div>

      <div className="flex gap-2">
        <button
          onClick={onRejectAll}
          className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
        >
          {t('common:cookies.rejectAll', 'Reject All')}
        </button>
        <button
          onClick={onAcceptAll}
          className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-primary hover:bg-primary-dark rounded-lg transition-colors"
        >
          {t('common:cookies.acceptAll', 'Accept All')}
        </button>
      </div>
      <button
        onClick={onSave}
        className="w-full px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
      >
        {t('common:cookies.savePreferences', 'Save Preferences')}
      </button>
    </div>
  );
};
