import { useCallback, useRef } from 'react';
import type React from 'react';

const RESTING: Record<string, string> = {
  '--rx': '0deg', '--ry': '0deg', '--mx': '50%', '--my': '50%', '--imgX': '0px', '--imgY': '0px',
};

/** 3D magnetic tilt: updates CSS custom properties directly, zero re-renders. */
export function useCardTilt() {
  const cardRef = useRef<HTMLDivElement>(null);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;   // 0–1
    const y = (e.clientY - r.top)  / r.height;  // 0–1
    el.style.setProperty('--rx',   `${(y - 0.5) * -16}deg`);
    el.style.setProperty('--ry',   `${(x - 0.5) *  16}deg`);
    el.style.setProperty('--mx',   `${x * 100}%`);
    el.style.setProperty('--my',   `${y * 100}%`);
    el.style.setProperty('--imgX', `${(x - 0.5) * -10}px`);
    el.style.setProperty('--imgY', `${(y - 0.5) * -10}px`);
  }, []);

  const onMouseLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    for (const [name, value] of Object.entries(RESTING)) el.style.setProperty(name, value);
  }, []);

  return { cardRef, onMouseMove, onMouseLeave };
}
