import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { EyeOff, Info } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { HIDE_WHEN_IMMERSED } from '../dive/diveStyle';
import { useOverlayPrefs } from '../overlayPrefsStore';

interface HeroIntroPanelProps {
  /** The headline block ("Find your home in …", builder, hint). */
  intro: React.ReactNode;
  /** The building chips under it, when the project has several. */
  chips?: React.ReactNode;
  /** It steps aside on its own: on a floor plan, or while the buyer is zoomed in on the picture. */
  stepAside: boolean;
}

const GLASS_PILL =
  'thumb-glass thumb-glass--clear pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/**
 * The hero's headline over the left of the picture, with its shade. It can cover homes in the photo, so the
 * buyer can hide it ("Hide text", remembered on the device) and bring it back from a small pill; it also
 * steps aside while they zoom in. The text itself never takes clicks: the homes behind it stay selectable.
 */
export const HeroIntroPanel: React.FC<HeroIntroPanelProps> = ({ intro, chips, stepAside }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const { showIntro, setShowIntro } = useOverlayPrefs();
  const visible = showIntro && !stepAside;
  const fade = reduced ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.25 } };

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div key="intro" {...fade} className={cn('pointer-events-none absolute inset-0', HIDE_WHEN_IMMERSED)}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-black/50 via-black/15 to-transparent landscape:hidden" />
          <div className="pointer-events-none absolute left-8 top-1/2 z-10 w-[min(30rem,42%)] -translate-y-1/2 xl:left-12 landscape:hidden">
            <button type="button" onClick={() => setShowIntro(false)} className={cn(GLASS_PILL, 'mb-4 min-h-[36px] px-3 text-xs')}>
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              {t('immersive.hideIntro', 'Hide text')}
            </button>
            {intro}
            {chips && <div className="pointer-events-auto mt-7">{chips}</div>}
          </div>
        </motion.div>
      )}
      {!showIntro && !stepAside && (
        <motion.div key="show" {...fade} className={cn('absolute bottom-20 left-8 z-10 xl:left-12 landscape:hidden', HIDE_WHEN_IMMERSED)}>
          <button type="button" onClick={() => setShowIntro(true)} className={GLASS_PILL}>
            <Info className="h-4 w-4" aria-hidden="true" />
            {t('immersive.showIntro', 'Show project info')}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
