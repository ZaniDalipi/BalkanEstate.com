import { useCallback, useState } from 'react';
import { fromShareParams, toShareParams, type ShareableScenario } from '../../domain/shareParams';

const STORAGE_KEY = 'balkan_estate_financing_scenario';

/** Saves the non-sensitive assumptions on this device only. */
export function useSavedScenario() {
  const [saved, setSaved] = useState<ShareableScenario | null>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? fromShareParams(new URLSearchParams(raw)) : null;
    } catch {
      return null;
    }
  });
  const save = useCallback((s: ShareableScenario) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, toShareParams(s).toString());
      setSaved(s);
      return true;
    } catch {
      return false; // storage full or blocked: nothing is lost, the calculator still works
    }
  }, []);
  return { saved, save };
}
