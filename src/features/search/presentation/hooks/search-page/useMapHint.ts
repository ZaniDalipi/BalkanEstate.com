import { useEffect, useState } from 'react';

const SEEN_KEY = 'hasSeenMapHint';
const SHOW_AFTER_MS = 3000;
const HIDE_AFTER_MS = 5000;

/**
 * "Tap Map" on a phone's list: shown 3s after the list opens, once per tab
 * session, for 5s.
 */
export function useMapHint(isMobile: boolean, mobileView: 'list' | 'map') {
    const [showMapHint, setShowMapHint] = useState(false);

    useEffect(() => {
        if (!isMobile || mobileView !== 'list' || sessionStorage.getItem(SEEN_KEY)) return;
        let hideTimer: ReturnType<typeof setTimeout> | undefined;
        const showTimer = setTimeout(() => {
            setShowMapHint(true);
            sessionStorage.setItem(SEEN_KEY, 'true');
            hideTimer = setTimeout(() => setShowMapHint(false), HIDE_AFTER_MS);
        }, SHOW_AFTER_MS);
        return () => {
            clearTimeout(showTimer);
            if (hideTimer) clearTimeout(hideTimer);
        };
    }, [isMobile, mobileView]);

    return { showMapHint, setShowMapHint };
}
