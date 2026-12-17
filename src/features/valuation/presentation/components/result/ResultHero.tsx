import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { RangeBar } from './RangeBar';
import { StatusBadge } from './StatusBadge';
import { useFormat } from './useFormat';

const CHIP = 'inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold tabular-nums text-white ring-1 ring-inset ring-white/25 backdrop-blur';

/** The headline figure: a value only when the evidence supports one, otherwise the range. */
export const ResultHero: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const reduce = useReducedMotion();
  const e = v.estimate;
  if (!e) return null;
  return (
    <motion.section initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.35 }}
      className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0a3cc2] via-primary to-[#3b82f6] px-6 pb-7 pt-6 text-center text-white shadow-[0_18px_50px_rgba(37,99,235,0.35)] sm:px-10 sm:pb-9 sm:pt-8"
      aria-labelledby="v2-hero-title">
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 -z-10 h-64 w-64 rounded-full bg-sky-300/30 blur-3xl" />
      <StatusBadge status={v.status} onDark />
      <h2 id="v2-hero-title" className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-white/75">
        {e.value !== null ? t('v2.result.estimatedValue', 'Estimated market value') : t('v2.result.likelyRange', 'Likely price range')}
      </h2>
      {e.value !== null ? (
        <p className="mt-2 text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl">{f.eur(e.value)}</p>
      ) : (
        <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{f.eur(e.low)} – {f.eur(e.high)}</p>
      )}
      <RangeBar low={e.low} high={e.high} value={e.value} />
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <span className={CHIP}>{t('v2.result.perSqm', '{{value}} per m²', { value: f.eur(e.ppsqm) })}</span>
        <span className={CHIP}>{v.areaSqm} m²</span>
      </div>
      <p className="mx-auto mt-5 max-w-md text-xs leading-relaxed text-white/70">
        {t('v2.result.rangeMeaning', 'The range shows how prices of the comparable properties are spread. It is not a guarantee that the sale price will fall inside it.')}
      </p>
    </motion.section>
  );
};
