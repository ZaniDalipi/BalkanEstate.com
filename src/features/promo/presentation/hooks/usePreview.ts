import { useEffect, useState } from 'react';
import { clearPreview, isPreviewStored, storePreview } from '../../data/promoStorage';

const CHANGE_EVENT = 'ad-preview-change';

export interface AdPreviewState {
  /** Preview mode highlights every ad slot so positions are easy to find. */
  active: boolean;
  /** Placement to scroll to / emphasise, from the ?adFocus= param (if any). */
  focus: string | null;
}

/**
 * Reads ad-preview intent from the URL (?adPreview=1&adFocus=<placement>) and
 * persists it for the browsing session, so links from the admin light up the
 * ad slots on the live site and keep them lit as the user navigates around.
 */
export function useAdPreview(): AdPreviewState {
  const [state, setState] = useState<AdPreviewState>({ active: false, focus: null });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('adPreview') === '1') storePreview();
    setState({ active: isPreviewStored(), focus: params.get('adFocus') });

    const onChange = () => setState((s) => ({ ...s, active: isPreviewStored() }));
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  return state;
}

/** Turn preview mode off for the session. */
export function exitAdPreview(): void {
  clearPreview();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
