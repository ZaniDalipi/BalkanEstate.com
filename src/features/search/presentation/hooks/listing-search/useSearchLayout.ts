import { useEffect, useState } from 'react';
import { getSearchLayout } from '@/src/shared/utils/searchLayout';

export type MobileView = 'list' | 'map';

/** Phone or tablet layout (kept up to date on resize), and which half a phone shows. */
export function useSearchLayout(defaultView: MobileView) {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [isTablet, setIsTablet] = useState(() => getSearchLayout() === 'tablet');
    const [mobileView, setMobileView] = useState<MobileView>(defaultView);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
            setIsTablet(getSearchLayout() === 'tablet');
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return { isMobile, isTablet, mobileView, setMobileView };
}
