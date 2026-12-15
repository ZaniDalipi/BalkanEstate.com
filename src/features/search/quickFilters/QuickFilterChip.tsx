import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDownIcon } from '@/constants';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import { GLASS_SURFACE } from './quickFilterStyles';

interface QuickFilterChipProps {
  /** The filter's name, shown while nothing is chosen ("Price"). */
  label: string;
  /** What is chosen, shown instead of the name ("€100k–€300k"), or null. */
  summary: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The panel's contents: the filter's choices. */
  children: React.ReactNode;
}

/** One quick filter on the map: a glass chip that drops a glass panel of choices. */
const QuickFilterChip: React.FC<QuickFilterChipProps> = ({ label, summary, open, onOpenChange, children }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const close = useRef(() => onOpenChange(false));
  close.current = () => onOpenChange(false);

  useEscapeLayer(panelRef, () => close.current(), open);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close.current();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const active = summary !== null;
  return (
    <div ref={rootRef} className="relative pointer-events-auto">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={active ? `${label}: ${summary}` : label}
        onClick={() => onOpenChange(!open)}
        className={`${GLASS_SURFACE} flex min-h-12 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          active || open ? 'text-primary ring-1 ring-primary/40' : 'text-neutral-700 hover:text-primary'
        }`}
      >
        <span className="max-w-[11rem] truncate">{summary ?? label}</span>
        <ChevronDownIcon className={`h-4 w-4 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={label}
            className={`${GLASS_SURFACE} absolute left-0 top-full z-10 mt-2 w-[min(24rem,calc(100vw-2rem))] rounded-3xl p-4`}
            initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={{ transformOrigin: 'top left' }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default QuickFilterChip;
