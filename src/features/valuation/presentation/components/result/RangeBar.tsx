import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { rangePosition } from '../../../domain/resultPresentation';
import { useFormat } from './useFormat';

interface Props { low: number; high: number; value: number | null }

/** Low → high band on the blue hero, with a marker for the point estimate when there is one. */
export const RangeBar: React.FC<Props> = ({ low, high, value }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const reduce = useReducedMotion();
  const pos = value === null ? null : rangePosition(value, low, high);
  return (
    <div className="mx-auto mt-6 w-full max-w-md" role="img"
      aria-label={t('v2.result.rangeAria', 'Likely range from {{low}} to {{high}}', { low: f.eur(low), high: f.eur(high) })}>
      <div className="relative h-3 rounded-full bg-white/20 ring-1 ring-inset ring-white/25">
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-white/50 via-white/80 to-white/50"
          initial={reduce ? false : { width: 0 }} animate={{ width: '100%' }} transition={{ duration: reduce ? 0 : 0.7, ease: 'easeOut' }} />
        {pos !== null && (
          <motion.span className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-primary shadow-[0_4px_14px_rgba(15,23,42,0.35)]"
            style={{ left: `${pos * 100}%` }} initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: reduce ? 0 : 0.5, duration: reduce ? 0 : 0.3 }} />
        )}
      </div>
      <div className="mt-2 flex justify-between text-xs font-semibold tabular-nums text-white/85">
        <span>{f.eur(low)}</span><span>{f.eur(high)}</span>
      </div>
    </div>
  );
};
