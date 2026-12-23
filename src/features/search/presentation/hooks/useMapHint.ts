import { useEffect, useState } from 'react';

const SEEN_KEY = 'hasSeenMapHint';
const SHOW_AFTER_MS = 3000;
const HIDE_AFTER_MS = 5000;

/** The "Tap Map" hint on a phone's list: once per session, after a moment, briefly. */
export function useMapHint(isListOnPhone: boolean): [boolean, (show: boolean) => void] {
    const [isShown, setIsShown] = useState(false);

    useEffect(() => {
        if (!isListOnPhone || sessionStorage.getItem(SEEN_KEY)) return;
        const timer = window.setTimeout(() => {
            setIsShown(true);
            sessionStorage.setItem(SEEN_KEY, 'true');
        }, SHOW_AFTER_MS);
        return () => window.clearTimeout(timer);
    }, [isListOnPhone]);

    useEffect(() => {
        if (!isShown) return;
        const timer = window.setTimeout(() => setIsShown(false), HIDE_AFTER_MS);
        return () => window.clearTimeout(timer);
    }, [isShown]);

    return [isShown, setIsShown];
}
