import { useEffect, useState, type RefObject } from 'react';

/** How far (0–100 %) the reader has scrolled through the element. */
export const useReadingProgress = (contentRef: RefObject<HTMLElement | null>): number => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const el = contentRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const scrolled = -rect.top;
      setProgress(Math.min(100, Math.max(0, total > 0 ? (scrolled / total) * 100 : 0)));
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [contentRef]);

  return progress;
};
