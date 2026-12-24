import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { EyeOff, Info } from 'lucide-react';
import { cn } from '@/src/shared/utils/cn';
import { HIDE_WHEN_IMMERSED } from '../dive/diveStyle';
import { useOverlayPrefs } from '../overlayPrefsStore';

interface HeroIntroPanelProps {
  /** The headline block ("Find your home in …", builder, hint). */
  intro: React.ReactNode;
  /** The building chips under it, when the project has several. */
  chips?: React.ReactNode;
  /** The availability legend at the foot of the column; it stays when the headline is hidden. */
  legend?: React.ReactNode;
  /** It steps aside on its own: on a floor plan, or while the buyer is zoomed in on the picture. */
  stepAside: boolean;
}

const GLASS_PILL =
  'thumb-glass thumb-glass--clear pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/**
 * The hero's left column over the picture: the headline (with its shade) above the availability legend.
 * One column, so on a short screen (a tablet held sideways) the headline gets the room left above the
 * legend instead of running into it: its area is a size container, and the intro drops its extras and
 * shrinks its type to fit (see ResidenceIntro). The headline can cover homes in the photo, so the buyer
 * can hide it ("Hide text", remembered on the device) and bring it back from a small pill; it also steps
 * aside while they zoom in. The text itself never takes clicks: the homes behind it stay selectable.
 */
export const HeroIntroPanel: React.FC<HeroIntroPanelProps> = ({ intro, chips, legend, stepAside }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const { showIntro, setShowIntro } = useOverlayPrefs();
  const visible = showIntro && !stepAside;
  const fade = reduced ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.25 } };

  return (
    <>
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            key="shade"
            {...fade}
            aria-hidden="true"
            className={cn('pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-black/50 via-black/15 to-transparent landscape:hidden', HIDE_WHEN_IMMERSED)}
          />
        )}
      </AnimatePresence>
      <div
        data-testid="hero-column"
        className={cn(
          'pointer-events-none absolute bottom-6 left-8 top-32 z-10 flex w-[min(30rem,max(42%,20rem))] flex-col justify-end gap-5 xl:left-12 landscape:top-28',
          HIDE_WHEN_IMMERSED
        )}
      >
        <div className="relative min-h-0 flex-1 [container-type:size] landscape:hidden">
          <AnimatePresence initial={false}>
            {visible && (
              <motion.div key="intro" {...fade} className="pointer-events-none flex h-full flex-col justify-center">
                <div>
                  <button
                    type="button"
                    onClick={() => setShowIntro(false)}
                    className={cn(GLASS_PILL, 'mb-4 min-h-[36px] px-3 text-xs [@container(max-height:24rem)]:mb-2')}
                  >
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    {t('immersive.hideIntro', 'Hide text')}
                  </button>
                </div>
                {intro}
                {chips && <div className="pointer-events-auto mt-7 [@container(max-height:24rem)]:mt-4 [@container(max-height:18rem)]:hidden">{chips}</div>}
              </motion.div>
            )}
            {!showIntro && !stepAside && (
              <motion.div key="show" {...fade} className="absolute bottom-0 left-0">
                <button type="button" onClick={() => setShowIntro(true)} className={GLASS_PILL}>
                  <Info className="h-4 w-4" aria-hidden="true" />
                  {t('immersive.showIntro', 'Show project info')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {legend && <div className="pointer-events-auto">{legend}</div>}
      </div>
    </>
  );
};
