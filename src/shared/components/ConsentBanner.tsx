import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { getCurrentLang } from './consent/consentLang';
import { useConsentBanner } from './consent/useConsentBanner';
import { ConsentStyles } from './consent/ConsentStyles';
import { ConsentCompactView } from './consent/ConsentCompactView';
import { ConsentSettingsView } from './consent/ConsentSettingsView';

// Re-exported so existing importers of this module keep working.
export {
  COOKIE_CONSENT_VERSION,
  DENY_ALL,
  getConsentRecord,
  getCookiePreferences,
  getEffectiveCookiePreferences,
  hasConsentedToCookies,
  hasConsentFor,
  openCookieSettings,
  useCookieConsent,
} from '../utils/cookieConsent';
export type {
  CookieConsentCategory,
  CookieConsentStatus,
  CookiePreferences,
} from '../utils/cookieConsent';

const ConsentBanner: React.FC = () => {
  const { t } = useTranslation(['common']);
  const {
    isVisible, mounted, showSettings, setShowSettings, preferences, setPreferences,
    handleAcceptAll, handleAcceptEssential, handleSavePreferences, handleDismiss,
  } = useConsentBanner();

  const lang = getCurrentLang();

  if (!mounted || !isVisible) return null;

  const banner = (
    <>
      <ConsentStyles />
      <div
        className="cookie-banner fixed z-[99998] left-3 right-3 sm:left-auto sm:right-6 sm:w-[22rem] bg-white border border-gray-200 rounded-xl shadow-md"
        role="dialog"
        aria-label={t('common:ui.consentBanner.cookieConsent', 'Cookie consent')}
      >
        <div className="p-3.5">
          {!showSettings ? (
            // Main banner view — compact
            <ConsentCompactView
              lang={lang}
              onDismiss={handleDismiss}
              onAcceptAll={handleAcceptAll}
              onRejectAll={handleAcceptEssential}
              onCustomize={() => setShowSettings(true)}
            />
          ) : (
            // Settings view — compact
            <ConsentSettingsView
              preferences={preferences}
              setPreferences={setPreferences}
              onDismiss={handleDismiss}
              onAcceptAll={handleAcceptAll}
              onRejectAll={handleAcceptEssential}
              onSave={handleSavePreferences}
            />
          )}
        </div>
      </div>
    </>
  );

  return createPortal(banner, document.body);
};

export default ConsentBanner;
