import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from 'framer-motion';
import { cn } from '@/src/shared/utils/cn';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import { SheetCloseButton } from '../public/explorer/drawer/SheetCloseButton';
import { shouldDismissSheet } from '@/src/shared/interaction/sheetDismiss';
import { useSheetFocus } from '@/src/shared/hooks/useSheetFocus';

interface GlassSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A dialog in the app's liquid glass, sized for the screen it is on. On
 * phones it is an iOS sheet: it rises from the bottom, never reaches into the
 * status bar (the clock and battery stay free), keeps clear of the home
 * indicator, scrolls inside itself, and is dismissed by pulling its header
 * down, the close button, the backdrop or Esc. On tablets and up it is a
 * centred card. Above the page and the apartment sheet (z 5000). For a
 * dashboard form with Cancel · Save in its bar, use FormSheet instead.
 */
export const GlassSheet: React.FC<GlassSheetProps> = (props) => {
  if (typeof document === 'undefined') return null;
  return createPortal(<AnimatePresence>{props.open && <Panel key="sheet" {...props} />}</AnimatePresence>, document.body);
};

const Panel: React.FC<GlassSheetProps> = ({ onClose, title, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const drag = useDragControls();
  useEscapeLayer(ref, onClose);
  useSheetFocus(ref);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (shouldDismissSheet(info.offset.y, info.velocity.y)) onClose();
  };

  const hidden = reduced ? { opacity: 0 } : desktop ? { opacity: 0, scale: 0.96, y: 12 } : { y: '100%' };
  const shown = reduced ? { opacity: 1 } : desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 };

  return (
    <div className={cn('fixed inset-0 z-[5000] flex justify-center', desktop ? 'items-center p-4' : 'items-end')}>
      <motion.div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={hidden}
        animate={shown}
        exit={hidden}
        transition={{ duration: reduced ? 0.15 : 0.4, ease: EASE }}
        drag={desktop || reduced ? false : 'y'}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={onDragEnd}
        className={cn(
          'thumb-glass thumb-glass--panel thumb-glass--bright relative flex w-full flex-col outline-none',
          desktop ? 'dialog-fit max-w-lg rounded-2xl' : 'rounded-t-[32px]'
        )}
        // Phones: as tall as its content, but never into the status bar.
        style={desktop ? undefined : { maxHeight: 'calc(100dvh - env(safe-area-inset-top, 0px) - 12px)' }}
      >
        <div
          className={cn('relative flex shrink-0 items-center gap-2 pl-6 pr-2', desktop ? 'pt-3' : 'touch-none pt-5')}
          onPointerDown={(e) => {
            // The close button stays a plain tap; anywhere else on the header pulls the sheet.
            if (!desktop && !(e.target as HTMLElement).closest('button')) drag.start(e);
          }}
        >
          {!desktop && <span aria-hidden="true" className="absolute left-1/2 top-2 h-[5px] w-10 -translate-x-1/2 rounded-full bg-slate-300" />}
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-[17px] font-semibold text-slate-900">
            {title}
          </h2>
          <SheetCloseButton onClose={onClose} />
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 sm:px-6"
          style={{ paddingBottom: desktop ? '1.5rem' : 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)' }}
        >
          {children}
        </div>
      </motion.div>
    </div>
  );
};
