import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { GLASS_CARD } from '../styles';
import { StatusBadge } from './StatusBadge';
import { useFormat } from './useFormat';

/** The headline figure: a value only when the evidence supports one, otherwise the range. */
export const ResultHero: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const reduce = useReducedMotion();
  const e = v.estimate;
  if (!e) return null;
  return (
    <motion.section initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.35 }}
      className={`${GLASS_CARD} p-6 text-center sm:p-8`} aria-labelledby="v2-hero-title">
      <StatusBadge status={v.status} />
      <h2 id="v2-hero-title" className="mt-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">
        {e.value !== null ? t('v2.result.estimatedValue', 'Estimated market value') : t('v2.result.likelyRange', 'Likely price range')}
      </h2>
      {e.value !== null ? (
        <p className="mt-2 text-4xl font-extrabold tabular-nums text-neutral-900 sm:text-5xl">{f.eur(e.value)}</p>
      ) : (
        <p className="mt-2 text-3xl font-extrabold tabular-nums text-neutral-900 sm:text-4xl">{f.eur(e.low)} – {f.eur(e.high)}</p>
      )}
      {e.value !== null && (
        <p className="mt-3 text-base text-neutral-700">
          {t('v2.result.range', 'Range')}: <span className="font-semibold tabular-nums">{f.eur(e.low)} – {f.eur(e.high)}</span>
        </p>
      )}
      <p className="mt-1 text-sm text-neutral-600 tabular-nums">
        {t('v2.result.perSqm', '{{value}} per m²', { value: f.eur(e.ppsqm) })} · {v.areaSqm} m²
      </p>
      <p className="mx-auto mt-4 max-w-md text-xs leading-relaxed text-neutral-500">
        {t('v2.result.rangeMeaning', 'The range shows how prices of the comparable properties are spread. It is not a guarantee that the sale price will fall inside it.')}
      </p>
    </motion.section>
  );
};
