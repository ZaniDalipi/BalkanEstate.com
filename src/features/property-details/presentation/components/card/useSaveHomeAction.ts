import { useCallback, useRef } from 'react';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useToggleSavedHome } from '@/src/features/saved';
import { dialogActions } from '@/src/app/store/dialogsStore';

/**
 * A card's heart: a signed-out visitor is asked to sign in, otherwise the listing is
 * saved or unsaved; `onFailed` runs when that fails. The latest app state and toggle are
 * read through refs, so the handler stays stable for the memoised card.
 */
export function useSaveHomeAction(property: Property, onFailed: () => void) {
  const { state } = useAppContext();
  const toggleSavedHome = useToggleSavedHome();
  const latest = useRef({ state, toggleSavedHome, onFailed });
  latest.current = { state, toggleSavedHome, onFailed };

  return useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const { state: now } = latest.current;
    if (!now.isAuthenticated && !now.user) {
      dialogActions.openAuth();
      return;
    }
    try {
      await latest.current.toggleSavedHome(property);
    } catch {
      latest.current.onFailed();
    }
  }, [property]);
}
