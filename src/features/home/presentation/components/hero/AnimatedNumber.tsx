import React, { useEffect, useRef, useState } from 'react';

/**
 * Counts up to a figure like "1,234" (keeping any suffix) once it scrolls
 * into view, over 1.5 s with an ease-out, after `delay` ms. No framer-motion.
 */
const AnimatedNumber: React.FC<{ value: string; delay?: number }> = ({ value, delay = 0 }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState('0');
  const hasAnimated = useRef(false);

  const numericMatch = value.match(/^([\d,]+)(.*)$/);
  const targetNum = numericMatch ? parseInt(numericMatch[1].replace(/,/g, ''), 10) : 0;
  const suffix = numericMatch ? numericMatch[2] : value;

  useEffect(() => {
    const el = ref.current;
    if (!el || hasAnimated.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || hasAnimated.current) return;
      hasAnimated.current = true;
      observer.disconnect();
      timer = setTimeout(() => {
        const duration = 1500;
        const start = Date.now();
        const tick = () => {
          const progress = Math.min((Date.now() - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.floor(eased * targetNum).toLocaleString());
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, delay);
    }, { threshold: 0.1 });
    observer.observe(el);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [targetNum, delay]);

  return <span ref={ref}>{display}{suffix}</span>;
};

export default AnimatedNumber;
