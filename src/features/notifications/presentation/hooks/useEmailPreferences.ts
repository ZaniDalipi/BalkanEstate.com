import { useCallback, useEffect, useState } from 'react';
import {
  allOptionalOff, withAllOptional, type EmailPreferences,
} from '../../domain/emailPreferences';
import { fetchEmailPreferences, saveEmailPreferences } from '../../data/emailPreferencesApi';

/**
 * The reader's email preferences: loaded once, each switch saved at once and
 * rolled back (with a warning) when the save fails.
 */
export function useEmailPreferences() {
  const [prefs, setPrefs] = useState<EmailPreferences | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchEmailPreferences()
      .then(p => { if (!cancelled) setPrefs(p); })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, []);

  // Throws on failure so the caller can roll the optimistic toggle back — a
  // switch that silently failed to save would tell the user they are
  // unsubscribed while the server keeps emailing them.
  const savePrefs = useCallback(async (updated: EmailPreferences, savedKey: string) => {
    await saveEmailPreferences(updated);
    setSaveError(false);
    setSaved(savedKey);
    setTimeout(() => setSaved(prev => prev === savedKey ? null : prev), 2000);
  }, []);

  const handleToggle = useCallback(async (key: keyof EmailPreferences, value: boolean) => {
    if (!prefs) return;
    const previous = prefs;
    setPrefs({ ...prefs, [key]: value });
    setSavingKey(key);
    try {
      await savePrefs({ ...prefs, [key]: value }, key);
    } catch {
      setPrefs(previous);
      setSaveError(true);
    } finally {
      setSavingKey(null);
    }
  }, [prefs, savePrefs]);

  const handleToggleAll = useCallback(async (enable: boolean) => {
    if (!prefs) return;
    const previous = prefs;
    const updated = withAllOptional(prefs, enable);
    setPrefs(updated);
    setSavingAll(true);
    try {
      await savePrefs(updated, 'all');
    } catch {
      setPrefs(previous);
      setSaveError(true);
    } finally {
      setSavingAll(false);
    }
  }, [prefs, savePrefs]);

  const allOff = prefs ? allOptionalOff(prefs) : false;

  return { prefs, savingKey, savingAll, loadError, saveError, saved, allOff, handleToggle, handleToggleAll };
}
