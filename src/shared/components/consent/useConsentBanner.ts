import { useEffect, useState } from 'react';
import {
  ACCEPT_ALL,
  COOKIE_SETTINGS_EVENT,
  DENY_ALL,
  getEffectiveCookiePreferences,
  hasConsentedToCookies,
  markConsentDismissed,
  notifyConsentChanged,
  saveConsentRecord,
  wasConsentDismissedThisSession,
  type CookieConsentStatus,
  type CookiePreferences,
} from '../../utils/cookieConsent';

/** When the banner shows, which view, the choices being made and what each button records. */
export function useConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [mounted, setMounted] = useState(false);
  // Nothing non-essential is pre-ticked: a pre-checked box is not valid consent.
  const [preferences, setPreferences] = useState<CookiePreferences>(DENY_ALL);

  useEffect(() => {
    setMounted(true);

    const openSettings = () => {
      // Start from the stored choice so it can be reviewed, then withdrawn or changed.
      setPreferences(getEffectiveCookiePreferences());
      setShowSettings(true);
      setIsVisible(true);
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, openSettings);

    let timer: ReturnType<typeof setTimeout> | undefined;
    // Closing the banner suppresses it for this browsing session only; it is not
    // consent, so the choice is put to the user again on their next visit.
    if (!hasConsentedToCookies() && !wasConsentDismissedThisSession()) {
      timer = setTimeout(() => setIsVisible(true), 1000);
    }

    return () => {
      window.removeEventListener(COOKIE_SETTINGS_EVENT, openSettings);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const saveConsent = (prefs: CookiePreferences, status: CookieConsentStatus) => {
    saveConsentRecord(prefs, status);
    setIsVisible(false);
    setShowSettings(false);
    // Let anything gating on consent react to the new choice.
    notifyConsentChanged(prefs);
  };

  const handleAcceptAll = () => saveConsent({ ...ACCEPT_ALL }, 'accepted');

  const handleAcceptEssential = () => saveConsent({ ...DENY_ALL }, 'rejected');

  const handleSavePreferences = () =>
    saveConsent({ ...preferences, essential: true }, 'custom');

  /**
   * Closing without choosing. Nothing is recorded as consent and no non-essential
   * cookie is set; the banner simply steps out of the way until the next visit.
   */
  const handleDismiss = () => {
    markConsentDismissed();
    setIsVisible(false);
    setShowSettings(false);
    // Re-assert the effective (stored, or essential-only) state for any listener.
    notifyConsentChanged(getEffectiveCookiePreferences());
  };

  // Escape closes the banner, same as the close button: dismissal, not consent.
  useEffect(() => {
    if (!isVisible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVisible]);

  return {
    isVisible,
    mounted,
    showSettings,
    setShowSettings,
    preferences,
    setPreferences,
    handleAcceptAll,
    handleAcceptEssential,
    handleSavePreferences,
    handleDismiss,
  };
}
