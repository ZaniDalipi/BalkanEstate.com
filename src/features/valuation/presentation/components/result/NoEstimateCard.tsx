import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { GLASS_CARD } from '../styles';
import { StatusBadge } from './StatusBadge';
import { useNoEstimateText } from './useNoEstimateText';

/** No figure at all: we say so plainly instead of inventing one. */
export const NoEstimateCard: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { title, text } = useNoEstimateText(v.status);
  return (
    <section className={`${GLASS_CARD} p-6 text-center sm:p-8`} aria-labelledby="v2-none-title">
      <SoftIcon name="info" className="mx-auto h-14 w-14" />
      <div className="mt-3"><StatusBadge status={v.status} /></div>
      <h2 id="v2-none-title" className="mt-4 text-xl font-bold text-neutral-900">
        {title}
      </h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-neutral-700">
        {text}
      </p>
    </section>
  );
};
