import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDownIcon } from '@/constants';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import { GLASS_SURFACE } from './quickFilterStyles';
import { opensLeftward } from './panelAlign';

interface QuickFilterChipProps {
  /** The filter's name, shown while nothing is chosen ("Price"). */
  label: string;
  /** What is chosen, shown instead of the name ("€100k–€300k"), or null. */
  summary: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The panel's contents: the filter's choices. */
  children: React.ReactNode;
  /** Shown before the label (More filters' sliders). */
  icon?: React.ReactNode;
  /** The panel's size and padding, for a panel that lays itself out (More filters). */
  panelClassName?: string;
}

/** One quick filter on the map: a glass chip that drops a glass panel of choices. */
const QuickFilterChip: React.FC<QuickFilterChipProps> = ({ label, summary, open, onOpenChange, children, icon, panelClassName = 'w-[min(24rem,calc(100vw-2rem))] p-4' }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [leftward, setLeftward] = useState(false);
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
        onClick={(e) => {
          if (!open) setLeftward(opensLeftward(e.currentTarget.getBoundingClientRect(), panelWidthPx(panelClassName), window.innerWidth));
          onOpenChange(!open);
        }}
        className={`${GLASS_SURFACE} flex min-h-12 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          active || open ? 'text-primary ring-1 ring-primary/40' : 'text-neutral-700 hover:text-primary'
        }`}
      >
        {icon}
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
            className={`${GLASS_SURFACE} absolute ${leftward ? 'right-0' : 'left-0'} top-full z-10 mt-2 rounded-2xl ${panelClassName}`}
            initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={{ transformOrigin: leftward ? 'top right' : 'top left' }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** The panel's width in pixels, read from its `w-[min(NNrem,…)]` class (16px a rem). */
function panelWidthPx(className: string): number {
  const rem = /w-\[min\((\d+)rem/.exec(className);
  return (rem ? Number(rem[1]) : 24) * 16;
}

export default QuickFilterChip;
