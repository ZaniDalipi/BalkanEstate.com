import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { GLASS_CARD } from '../styles';
import { StatusBadge } from './StatusBadge';

/** No figure at all: we say so plainly instead of inventing one. */
export const NoEstimateCard: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const unsupported = v.status === 'UNSUPPORTED_PROPERTY_TYPE';
  return (
    <section className={`${GLASS_CARD} p-6 text-center sm:p-8`} aria-labelledby="v2-none-title">
      <SoftIcon name="info" className="mx-auto h-14 w-14" />
      <div className="mt-3"><StatusBadge status={v.status} /></div>
      <h2 id="v2-none-title" className="mt-4 text-xl font-bold text-neutral-900">
        {unsupported ? t('v2.none.unsupportedTitle', 'Automated valuation is not available for this property type yet') : t('v2.none.title', 'Not enough reliable market information')}
      </h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-neutral-700">
        {unsupported
          ? t('v2.none.unsupported', 'Properties like this are valued on their income, zoning or use, and we do not have reliable evidence for that here. A local property professional can assess it properly.')
          : t('v2.none.insufficient', "We don't have enough reliable market information for an accurate automated estimate in this location yet. A local property professional can help you understand your property's potential market value.")}
      </p>
    </section>
  );
};
