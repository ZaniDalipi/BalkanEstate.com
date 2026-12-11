import { useEffect, useRef, useState } from 'react';

/**
 * The cards fly in when the rentals arrive (for 2.5 s): when loading goes
 * from true to false. Kept as the rentals page has always had it.
 */
export function useLoadEntrance(isLoading: boolean): boolean {
    const [animateCards, setAnimateCards] = useState(true);
    const prevLoadingRef = useRef(true);
    useEffect(() => {
        if (prevLoadingRef.current && !isLoading) {
            setAnimateCards(true);
            const timer = setTimeout(() => setAnimateCards(false), 2500);
            return () => clearTimeout(timer);
        }
        prevLoadingRef.current = isLoading;
    }, [isLoading]);
    return animateCards;
}
