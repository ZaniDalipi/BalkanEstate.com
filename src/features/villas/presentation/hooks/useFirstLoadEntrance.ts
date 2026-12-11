import { useEffect, useRef, useState } from 'react';

/**
 * The cards fly in once, when the villas first arrive (for 2.5 s). Only once:
 * a realtime reload must not replay the staggered entrance over cards already
 * on screen.
 */
export function useFirstLoadEntrance(isLoading: boolean): boolean {
    const [animateCards, setAnimateCards] = useState(true);
    const hasPlayedEntranceRef = useRef(false);
    useEffect(() => {
        if (isLoading || hasPlayedEntranceRef.current) return;
        hasPlayedEntranceRef.current = true;
        setAnimateCards(true);
        const timer = setTimeout(() => setAnimateCards(false), 2500);
        return () => clearTimeout(timer);
    }, [isLoading]);
    return animateCards;
}
