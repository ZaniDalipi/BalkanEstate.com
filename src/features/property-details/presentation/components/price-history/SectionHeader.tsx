import React from 'react';
import type { TFunction } from 'i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The section title, with the number of recorded changes. */
const SectionHeader: React.FC<{ count?: number; t: TFunction }> = ({ count, t }) => (
  <div className="flex items-center gap-2 mb-5">
    <SoftIcon name="trendUp" className="w-7 h-7 flex-shrink-0" />
    <h3 className="text-lg font-bold text-neutral-900">{t('property:priceHistorySection.title', 'Price History')}</h3>
    {count != null && count > 0 && (
      <span className="text-xs font-bold bg-primary/10 text-primary rounded-full px-2 py-0.5">
        {t('property:priceHistorySection.records', { count, defaultValue: 'Records: {{count}}' })}
      </span>
    )}
  </div>
);

export default SectionHeader;
