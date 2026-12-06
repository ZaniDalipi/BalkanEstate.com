import { useEffect, useRef, useState } from 'react';

/** Scroll this far before the breadcrumb folds away. */
const COLLAPSE_AFTER_PX = 50;
/** Scroll back up this much before it returns. */
const EXPAND_BUFFER_PX = 10;

/** On phones the breadcrumb folds away while scrolling down and returns on scrolling up. */
export function useBreadcrumbCollapse(): boolean {
  const [collapsed, setCollapsed] = useState(false);
  const lastScrollY = useRef(0);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isMobile) {
      setCollapsed(false);
      return;
    }
    const onScroll = () => {
      const y = window.scrollY;
      if (y > COLLAPSE_AFTER_PX && y > lastScrollY.current) setCollapsed(true);
      else if (y < lastScrollY.current - EXPAND_BUFFER_PX) setCollapsed(false);
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isMobile]);

  return collapsed;
}
