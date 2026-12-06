import { useEffect, useState } from 'react';
import { getSearchLayout } from '@/src/shared/utils/searchLayout';

/** Phone (under 768px) or tablet layout, following window resizes. */
export function useSearchViewport() {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
    const [isTablet, setIsTablet] = useState(() => getSearchLayout() === 'tablet');

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
            setIsTablet(getSearchLayout() === 'tablet');
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return { isMobile, isTablet };
}
