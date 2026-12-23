import { useEffect, useState } from 'react';
import { getSearchLayout } from '@/src/shared/utils/searchLayout';

const read = () => ({ isMobile: window.innerWidth < 768, isTablet: getSearchLayout() === 'tablet' });

/** Which of the search page's layouts fits the window. */
export function useSearchScreen() {
    const [screen, setScreen] = useState(read);
    useEffect(() => {
        const update = () => setScreen((current) => {
            const next = read();
            return next.isMobile === current.isMobile && next.isTablet === current.isTablet ? current : next;
        });
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    return screen;
}
