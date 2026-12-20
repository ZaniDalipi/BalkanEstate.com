import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MousePointerClick } from 'lucide-react';
import type { Development, UnitsSummary } from '../../../../domain/types';
import { formatPrice } from '../../../../domain/format';
import { splitAtToken } from '../../../../domain/splitAtToken';
import { FRAME_DRIVEN } from '../motion/frameDriven';
import { BuilderByline } from '../builder/BuilderByline';

interface ResidenceIntroProps {
  development: Development;
  summary?: UnitsSummary;
  /** Opens the company behind the residence (its own page); without it no byline shows. */
  onViewBuilder?: () => void;
}

const NAME = '\u0000name\u0000';
const rise = (delay: number) => ({ ...FRAME_DRIVEN, initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] } });

/**
 * The hero's headline over the rendering: where it is, "Find your home in
 * <name>", how many homes are free and from what price, who is behind it
 * ("Built by …", to the company's page), and a hint that the building itself
 * is the way in. It sits in the hero's size container (HeroIntroPanel): when the
 * room above the legend is short (a tablet held sideways), the type shrinks and
 * the extras go, least needed first: the hint (also gone on touch screens, where
 * there is no hover), the byline, then the place line.
 */
export const ResidenceIntro: React.FC<ResidenceIntroProps> = ({ development, summary, onViewBuilder }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const enter = (delay: number) => (reduced ? {} : rise(delay));
  const headline = t('immersive.headline', { name: NAME, defaultValue: 'Find your home in {{name}}' });
  const parts = splitAtToken(headline, NAME);
  const place = [development.city, development.country].filter(Boolean).join(' · ');
  const from = summary?.priceMin ? formatPrice(summary.priceMin, summary.currency) : null;

  return (
    <div className="text-white [text-shadow:0_1px_24px_rgba(0,0,0,0.35)]">
      {place && (
        <motion.p {...enter(0.1)} className="text-xs font-semibold uppercase tracking-[0.22em] text-white/80 [@container(max-height:17rem)]:hidden">
          {place}
        </motion.p>
      )}
      <motion.h1 {...enter(0.2)} className="mt-4 text-[length:clamp(1.75rem,min(12cqh,15cqw),3rem)] font-light leading-[1.04] tracking-tight xl:text-[length:clamp(1.75rem,min(12cqh,15cqw),3.75rem)] [@container(max-height:24rem)]:mt-2">
        {parts ? (
          <>
            {parts.before}
            <span className="font-semibold">{development.name}</span>
            {parts.after}
          </>
        ) : (
          development.name
        )}
      </motion.h1>
      {summary && summary.total > 0 && (
        <motion.p {...enter(0.35)} className="mt-5 text-base text-white/90 [@container(max-height:24rem)]:mt-2">
          {t('explorer.availableOfTotal', { available: summary.available, total: summary.total, defaultValue: '{{available}} of {{total}} available' })}
          {from && <span className="text-white/70"> · {t('immersive.priceFrom', { price: from, defaultValue: 'From {{price}}' })}</span>}
        </motion.p>
      )}
      {onViewBuilder && (
        // The headline does not take clicks (the building behind it does); the byline does.
        <motion.div {...enter(0.42)} className="pointer-events-auto mt-4 [text-shadow:none] [@container(max-height:22rem)]:hidden">
          <BuilderByline builder={development.builder} onOpen={onViewBuilder} />
        </motion.div>
      )}
      <motion.p {...enter(0.5)} className="thumb-glass thumb-glass--clear relative mt-7 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white [text-shadow:none] pointer-coarse:hidden [@container(max-height:28rem)]:hidden">
        <MousePointerClick className="h-4 w-4" aria-hidden="true" />
        {t('immersive.hint', 'Hover the building and choose an apartment')}
      </motion.p>
    </div>
  );
};
